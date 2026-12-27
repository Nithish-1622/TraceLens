package lens;

record Scenario(Route route,Workload workload,int rate,int count,int users,int thinkMs,int seed) {
    Scenario {
        if(route==null||workload==null||rate<1||rate>10000||count<1||count>20000||
            users<1||users>5000||thinkMs<0||thinkMs>60000||route.nodes().size()*count>200000)
            throw new IllegalArgumentException("Workload outside simulation budget");
    }

    Scenario repeat(Route model,int offered,int randomSeed) {
        return new Scenario(model,workload,offered,count,users,thinkMs,randomSeed);
    }
}
