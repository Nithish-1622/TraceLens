package lens;

import java.util.*;

record Station(String name, Kind kind, Source source, int workers, double meanMs, int queue,
               Demand demand, List<Double> samples, int hitPercent, int errorPercent, Integer replicas) {
    Station(String name, Kind kind, Source source, int workers, double meanMs, int queue,
            Demand demand,List<Double> samples,int hitPercent,int errorPercent){
        this(name,kind,source,workers,meanMs,queue,demand,samples,hitPercent,errorPercent,1);
    }
    enum Kind { GATEWAY, SERVICE, DATABASE, CACHE, WORKER, QUEUE, EXTERNAL }
    enum Source { OBSERVED, DECLARED, INFERRED, SIMULATED }

    Station {
        if(replicas==null)replicas=1;
        if(replicas<1||replicas>16)throw new IllegalArgumentException("Invalid replica count");
        if (name==null || !name.matches("[A-Za-z0-9._-]{1,80}") || kind==null ||
            source==null || demand==null || workers<1 || workers>128 ||
            !Double.isFinite(meanMs) || meanMs<=0 || meanMs>60000 ||
            queue<0 || queue>20000 || hitPercent<0 || hitPercent>100 ||
            errorPercent<0 || errorPercent>100 || (kind!=Kind.CACHE && hitPercent!=0))
            throw new IllegalArgumentException("Invalid station");
        samples=samples==null?List.of():List.copyOf(samples);
        if(samples.size()>500 || demand==Demand.EMPIRICAL && samples.isEmpty()
           || samples.stream().anyMatch(v->!Double.isFinite(v)||v<=0||v>60000))
            throw new IllegalArgumentException("Invalid demand samples");
    }

    Station scaled(int capacity) {
        return new Station(name,kind,Source.SIMULATED,capacity,meanMs,queue,demand,samples,hitPercent,errorPercent,replicas);
    }
}
