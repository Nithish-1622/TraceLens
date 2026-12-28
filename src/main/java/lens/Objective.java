package lens;

record Objective(double p95Ms,double errorPercent,double utilizationPercent) {
    Objective {
        if(!(p95Ms>0 && p95Ms<=1e9 && errorPercent>=0 && errorPercent<=100 &&
            utilizationPercent>0 && utilizationPercent<=100))
            throw new IllegalArgumentException("Invalid objectives");
    }

    boolean passes(Network.Result r) {
        return r.completed()>0 && r.p95()<=p95Ms &&
            (r.rejected()+r.failed())*100d/(r.completed()+r.failed()+r.rejected())<=errorPercent &&
            r.resources().stream().allMatch(s->s.utilization()*100<=utilizationPercent+1e-8);
    }
}
