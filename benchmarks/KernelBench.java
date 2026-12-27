package lens;

import java.util.*;

public class KernelBench {
    public static void main(String[] args) {
        var n = new Station("api",Station.Kind.SERVICE,Station.Source.DECLARED,
            8,10,100,Demand.EXPONENTIAL,List.of(),0,0);
        var route=new Route(List.of(n),List.of(),"api");
        var config=new Scenario(route,Workload.POISSON,600,20000,1,0,42);
        double[] samples=new double[30];
        for(int i=-10;i<samples.length;i++){
            long start=System.nanoTime();
            var result=new Network(config).run();
            if(result.completed()+result.rejected()!=20000)throw new AssertionError();
            if(i>=0)samples[i]=(System.nanoTime()-start)/1e6;
        }
        Arrays.sort(samples);
        System.out.printf(Locale.ROOT,"Java %s, %d processors, median %.3f ms, P95 %.3f ms%n",
            System.getProperty("java.version"),Runtime.getRuntime().availableProcessors(),
            (samples[14]+samples[15])/2,samples[28]);
    }
}
