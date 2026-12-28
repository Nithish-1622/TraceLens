package lens;

import java.util.*;

final class Workers {
    record Waiting(int id,double at){}
    record Stats(String name,int visits,int refused,int peakQueue,double meanWait,double utilization){}
    enum Admission { RUN, WAIT, REJECT }
    final Station model;
    private final ArrayDeque<Waiting> queue=new ArrayDeque<>();
    private int active,peak,visits,refused;
    private double waitMs,busy;

    Workers(Station model){this.model=model;}

    int load(){return active+queue.size();}
    int occupied(){return active;}
    int waiting(){return queue.size();}
    void hold(double duration){busy+=duration;}

    Admission admit(int id,double at){
        if(active<model.workers()){active++;return Admission.RUN;}
        if(queue.size()>=model.queue()){refused++;return Admission.REJECT;}
        queue.addLast(new Waiting(id,at));
        peak=Math.max(peak,queue.size());
        return Admission.WAIT;
    }

    double start(double duration){
        if(active<=0||active>model.workers()) throw new IllegalStateException("Invalid allocation");
        visits++;
        busy+=duration;
        return duration;
    }

    int release(double at){
        if(active==0)throw new IllegalStateException("Unexpected release");
        var next=queue.pollFirst();
        if(next==null){active--;return -1;}
        waitMs+=at-next.at();
        return next.id();
    }

    Stats stats(double end){
        if(active!=0||!queue.isEmpty())throw new IllegalStateException("Unfinished work");
        return new Stats(model.name(),visits,refused,peak,waitMs/Math.max(1,visits),
            busy/(Math.max(1e-12,end)*model.workers()));
    }
}
