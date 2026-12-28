package lens;

import java.util.*;
import java.util.concurrent.CancellationException;
import static lens.EventClock.Type.*;

final class Network {
    record Frame(double time,int request,String station,String event){}
    record Result(int completed,int rejected,int failed,double p95,double throughput,double duration,
                  List<Workers.Stats> resources,List<Frame> frames){}
    private final Scenario config;
    private final EventClock clock=new EventClock();
    private final List<Workers> resources;
    private final double[] arrivals,latencies;
    private final boolean[] ended;
    private final List<Frame> frames=new ArrayList<>();
    private int issued,completed,rejected,failed;

    Network(Scenario config){
        this.config=config;
        resources=config.route().steps().stream().map(Workers::new).toList();
        arrivals=new double[config.count()];
        latencies=new double[config.count()];
        ended=new boolean[config.count()];
    }

    private void issue(double time){
        arrivals[issued]=time;
        clock.add(time,ENTER,issued++,0);
    }

    private void record(int request,int index,String type) {
        if(frames.size()<250)frames.add(new Frame(clock.now,request,resources.get(index).model.name(),type));
    }

    // Derive each draw from stable request coordinates so queue order cannot change paired samples.
    private SplittableRandom random(int id,int index,int stream) {
        return new SplittableRandom(((long)config.seed()<<32) ^ ((long)id<<10) ^ (index<<3) ^ stream);
    }

    private void start(int id,int index) {
        Workers pool=resources.get(index);
        Station n=pool.model;
        double cost=n.demand().sample(n.meanMs(),n.samples(),random(id,index,0));
        clock.add(clock.now+pool.start(cost),EXIT,id,index);
        record(id,index,"Started");
    }

    private void end(int id,int index,String status) {
        if(ended[id])throw new IllegalStateException("Duplicate completion");
        ended[id]=true;
        switch(status){
            case "Failed" -> failed++;
            case "Rejected" -> rejected++;
            default -> latencies[completed++]=clock.now-arrivals[id];
        }
        record(id,index,status);
        if(config.workload()==Workload.CLOSED&&issued<config.count())issue(clock.now+config.thinkMs());
    }

    Result run() {
        if(config.workload()==Workload.CLOSED){
            while(issued<Math.min(config.users(),config.count()))issue(0);
        }else{
            var rng=new SplittableRandom(config.seed());
            issue(0);
            while(issued<config.count())issue(arrivals[issued-1]+config.workload().interval(issued,config.count(),config.rate(),rng));
        }
        while(!clock.finished()){
            if(Thread.currentThread().isInterrupted())throw new CancellationException();
            var event=clock.next();
            int id=event.request(), index=event.station();
            var pool=resources.get(index);
            if(event.type()==ENTER){
                switch(pool.admit(id,clock.now)){
                    case RUN -> start(id,index);
                    case WAIT -> record(id,index,"Queued");
                    case REJECT -> end(id,index,"Rejected");
                }
            }else{
                int next=pool.release(clock.now);
                if(next>=0)start(next,index);
                if(random(id,index,1).nextInt(100)<pool.model.errorPercent())end(id,index,"Failed");
                else if(random(id,index,2).nextInt(100)<pool.model.hitPercent())end(id,index,"Cache hit");
                else if(index+1==resources.size())end(id,index,"Completed");
                else clock.add(clock.now,ENTER,id,index+1);
            }
        }
        if(completed+failed+rejected!=config.count())throw new IllegalStateException("Incomplete accounting");
        Arrays.sort(latencies,0,completed);
        return new Result(completed,rejected,failed,completed==0?0:latencies[(int)Math.ceil(.95*completed)-1],
            completed*1000/Math.max(clock.now,1e-12),clock.now,resources.stream().map(r->r.stats(clock.now)).toList(),
            List.copyOf(frames));
    }
}
