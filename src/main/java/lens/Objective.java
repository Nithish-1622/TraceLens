package lens;

record Objective(double p95Ms,double errorPercent,double utilizationPercent,Double minimumThroughput,Integer maximumQueue) {
    Objective(double latency,double error,double utilization){this(latency,error,utilization,null,null);}
    Objective {
        if((minimumThroughput!=null&&!(minimumThroughput>=0&&minimumThroughput<=1e9))||(maximumQueue!=null&&(maximumQueue<0||maximumQueue>20000))||!(p95Ms>0 && p95Ms<=1e9 && errorPercent>=0 && errorPercent<=100 &&
            utilizationPercent>0 && utilizationPercent<=100))
            throw new IllegalArgumentException("Invalid objectives");
    }

    boolean passes(Network.Result r) {
        return (minimumThroughput==null||r.throughput()>=minimumThroughput)
            && (maximumQueue==null||r.resources().stream().allMatch(s->s.peakQueue()<=maximumQueue))
            && r.completed()>0 && r.p95()<=p95Ms &&
            (r.rejected()+r.failed())*100d/(r.completed()+r.failed()+r.rejected())<=errorPercent &&
            r.resources().stream().allMatch(s->s.utilization()*100<=utilizationPercent+1e-8);
    }
}
