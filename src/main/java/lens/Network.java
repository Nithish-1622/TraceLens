package lens;

import java.util.*;
import java.util.concurrent.CancellationException;
import static lens.EventClock.Type.*;
import static lens.Execution.Mode.*;

final class Network {
    record Frame(double time,int request,String station,String event,int replica,int busy,int queued,
                 int events,int completed,int losses,int peak){}
    record Result(int completed,int rejected,int failed,double p95,double throughput,double duration,
                  List<Workers.Stats> resources,List<Frame> frames,double p50,double p99,int timeouts,int deliveryFailures){
        Result(int completed,int rejected,int failed,double p95,double throughput,double duration,
               List<Workers.Stats> resources,List<Frame> frames){
            this(completed,rejected,failed,p95,throughput,duration,resources,frames,0,0,0,0);
        }
    }
    private final Scenario config;
    private final Execution policy;
    private final EventClock clock=new EventClock();
    private final PlaybackLog log=new PlaybackLog();
    private final Workers[][] pools;
    private final int[][] children;
    private final int[] parent,turn,replica,attempt,pending,cursor;
    private final double[] arrivals,latencies,blocked;
    private final String[] problems;
    private final boolean[] ended;
    private int issued,completed,rejected,failed,timeouts,deliveryFailures;

    Network(Scenario config){
        this.config=config;
        policy=config.execution();
        var nodes=config.route().steps();
        int n=nodes.size(), slots=config.count()*n;
        pools=new Workers[n][];
        parent=new int[n]; turn=new int[n]; children=new int[n][];
        Arrays.fill(parent,-1);
        var names=nodes.stream().map(Station::name).toList();
        for(int i=0;i<n;i++){
            Station node=nodes.get(i);
            pools[i]=new Workers[node.replicas()];
            Arrays.setAll(pools[i],j->new Workers(node));
            children[i]=config.route().links().stream().filter(l->l.startsWith(node.name()+">"))
                .mapToInt(l->names.indexOf(l.split(">")[1])).toArray();
            for(int child:children[i])parent[child]=i;
        }
        replica=new int[slots];attempt=new int[slots];pending=new int[slots];cursor=new int[slots];
        blocked=new double[slots];problems=new String[slots];
        arrivals=new double[config.count()];latencies=new double[config.count()];ended=new boolean[config.count()];
    }

    private int slot(int id,int i){return id*pools.length+i;}
    private Workers pool(int id,int i){return pools[i][replica[slot(id,i)]];}
    private void issue(double time){
        arrivals[issued]=time;
        if(policy.deadlineMs()>0)clock.add(time+policy.deadlineMs(),DEADLINE,issued,0);
        clock.add(time,ENTER,issued++,0);
    }
    private void record(int id,int i,String event){
        var w=pool(id,i);
        log.add(new Frame(clock.now,id,w.model.name(),event,replica[slot(id,i)]+1,w.occupied(),w.waiting(),1,
            event.equals("Completed")?1:0,Set.of("Failed","Rejected","Timeout").contains(event)?1:0,w.waiting()));
    }
    private SplittableRandom random(int id,int i,int stream){
        return new SplittableRandom(((long)config.seed()<<32)^((long)id<<12)^(i<<5)^(attempt[slot(id,i)]<<2)^stream);
    }
    private void start(int id,int i){
        var w=pool(id,i);
        var n=w.model;
        double cost=n.demand().sample(n.meanMs(),n.samples(),random(id,i,0));
        clock.add(clock.now+w.start(cost),EXIT,id,i);
        record(id,i,"Started");
    }
    private void release(int id,int i){
        var w=pool(id,i);
        int next=w.release(clock.now);
        record(id,i,"Released");
        if(next>=0)start(next,i);
    }
    private void end(int id,int i,String status){
        if(ended[id])return;
        ended[id]=true;
        if(status==null){latencies[completed++]=clock.now-arrivals[id];status="Completed";}
        else if(status.equals("Rejected"))rejected++;
        else failed++;
        record(id,i,status);
        if(config.workload()==Workload.CLOSED&&issued<config.count())issue(clock.now+config.thinkMs());
    }
    private void returned(int id,int i,String problem){
        if(i==0||policy.mode()==PIPELINE){end(id,i,problem);return;}
        if(policy.mode()==ASYNC){if(problem!=null)deliveryFailures++;record(id,i,problem==null?"Delivered":"Delivery failed");return;}
        int p=parent[i],k=slot(id,p);
        if(problem!=null)problems[k]=problem;
        if(--pending[k]>0)return;
        if(!ended[id]&&policy.mode()==SEQUENTIAL&&problems[k]==null&&cursor[k]<children[p].length){
            pending[k]=1;
            clock.add(clock.now,ENTER,id,children[p][cursor[k]++]);return;
        }
        pool(id,p).hold(clock.now-blocked[k]);
        release(id,p);
        returned(id,p,problems[k]);
    }
    private void enter(int id,int i){
        if(ended[id]&&policy.mode()!=ASYNC){returned(id,i,"Timeout");return;}
        int r=turn[i]++%pools[i].length;
        if(policy.routing()==Execution.Routing.LEAST_BUSY)
            for(int j=0;j<pools[i].length;j++)if(pools[i][j].load()<pools[i][r].load())r=j;
        replica[slot(id,i)]=r;
        switch(pool(id,i).admit(id,clock.now)){
            case RUN -> start(id,i);
            case WAIT -> record(id,i,"Queued");
            case REJECT -> {record(id,i,"Refused");returned(id,i,"Rejected");}
        }
    }
    private void exit(int id,int i){
        int k=slot(id,i);
        var n=pool(id,i).model;
        boolean error=random(id,i,1).nextInt(100)<n.errorPercent();
        boolean hit=random(id,i,2).nextInt(100)<n.hitPercent();
        if(ended[id]&&policy.mode()!=ASYNC){release(id,i);returned(id,i,"Timeout");return;}
        if(error||hit||children[i].length==0){
            release(id,i);
            if(error&&attempt[k]<policy.retries()){
                attempt[k]++;record(id,i,"Retry");clock.add(clock.now,ENTER,id,i);return;
            }
            if(hit&&!error)record(id,i,"Cache hit");
            returned(id,i,error?"Failed":null);return;
        }
        switch(policy.mode()){
            case PIPELINE -> {release(id,i);clock.add(clock.now,ENTER,id,children[i][0]);}
            case ASYNC -> {
                release(id,i);
                for(int child:children[i])clock.add(clock.now,ENTER,id,child);
                record(id,i,"Published");returned(id,i,null);
            }
            case SEQUENTIAL,PARALLEL -> {
                blocked[k]=clock.now;
                pending[k]=policy.mode()==PARALLEL?children[i].length:1;
                record(id,i,"Waiting");
                for(int j=0;j<pending[k];j++)clock.add(clock.now,ENTER,id,children[i][cursor[k]++]);
            }
        }
    }
    private Workers.Stats aggregate(Workers[] group,double duration){
        int visits=0,refused=0,peak=0;double wait=0,utilization=0;
        for(var w:group){
            var s=w.stats(duration);
            visits+=s.visits();refused+=s.refused();peak=Math.max(peak,s.peakQueue());
            wait+=s.meanWait()*s.visits();utilization+=s.utilization();
        }
        return new Workers.Stats(group[0].model.name(),visits,refused,peak,wait/Math.max(visits,1),utilization/group.length);
    }
    Result run(){
        if(config.workload()==Workload.CLOSED){
            while(issued<Math.min(config.users(),config.count()))issue(0);
        }else{
            var rng=new SplittableRandom(config.seed());
            issue(0);
            while(issued<config.count())issue(arrivals[issued-1]+config.workload().interval(issued,config.count(),config.rate(),rng));
        }
        double duration=0;
        while(!clock.finished()){
            if(Thread.currentThread().isInterrupted())throw new CancellationException();
            var event=clock.next();
            int id=event.request(),i=event.station();
            if(event.type()==DEADLINE&&ended[id])continue;
            duration=clock.now;
            switch(event.type()){
                case ENTER -> enter(id,i);
                case EXIT -> exit(id,i);
                case DEADLINE -> {timeouts++;end(id,0,"Timeout");}
            }
        }
        if(completed+failed+rejected!=config.count())throw new IllegalStateException("Incomplete accounting");
        Arrays.sort(latencies,0,completed);
        List<Workers.Stats> stats=new ArrayList<>();
        for(var group:pools)stats.add(aggregate(group,duration));
        return new Result(completed,rejected,failed,completed==0?0:latencies[(int)Math.ceil(.95*completed)-1],
            completed*1000/Math.max(duration,1e-12),duration,List.copyOf(stats),log.frames(),
            completed==0?0:latencies[(completed-1)/2],
            completed==0?0:latencies[(int)Math.ceil(.99*completed)-1],timeouts,deliveryFailures);
    }
}
