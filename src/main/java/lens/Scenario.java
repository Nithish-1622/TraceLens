package lens;

record Scenario(Route route,Workload workload,int rate,int count,int users,int thinkMs,int seed,Execution execution) {
    Scenario(Route route,Workload workload,int rate,int count,int users,int thinkMs,int seed){
        this(route,workload,rate,count,users,thinkMs,seed,Execution.DEFAULT);
    }
    Scenario {
        if(execution==null)execution=Execution.DEFAULT;
        if(route==null||workload==null||rate<1||rate>10000||count<1||count>20000||
            users<1||users>5000||thinkMs<0||thinkMs>60000||(long)route.nodes().size()*count*(1+execution.retries())>200000)
            throw new IllegalArgumentException("Workload outside simulation budget");
        if(route.links().size()!=route.nodes().size()-1)
            throw new IllegalArgumentException("Shared descendants require an explicit join policy");
        if(execution.mode()==Execution.Mode.PIPELINE && route.links().stream()
           .map(s->s.split(">")[0]).distinct().count()!=route.links().size())
            throw new IllegalArgumentException("Pipeline requires one path");
    }

    Scenario repeat(Route model,int offered,int randomSeed) {
        return new Scenario(model,workload,offered,count,users,thinkMs,randomSeed,execution);
    }
}
