package lens;

import java.util.*;
import java.util.function.IntConsumer;

record Sweep(Scenario base,Route candidate,Objective objective,List<Integer> rates,int repeats, Long architecture) {
    Sweep(Scenario base,Route candidate,Objective objective,List<Integer> rates,int repeats){this(base,candidate,objective,rates,repeats,null);}
    record Point(String model,int offered,double low,double high,double throughput,double error,
                 boolean passes,int completedRuns){}
    record Report(List<Point> points,Network.Result baseline,Network.Result candidate){}
    Sweep {
        rates=List.copyOf(rates);
        if(base==null || candidate==null || objective==null || rates.isEmpty() || rates.size()>8 ||
            repeats<2 || repeats>10 || rates.stream().anyMatch(r->r<1||r>10000) ||
            new HashSet<>(rates).size()!=rates.size() || !rates.contains(base.rate()) ||
            (long)base.count()*rates.size()*repeats*(1+base.execution().retries())*(base.route().nodes().size()+candidate.nodes().size())>2000000)
            throw new IllegalArgumentException("Invalid sweep");
        if(base.workload()==Workload.CLOSED && rates.size()!=1)throw new IllegalArgumentException("Closed load uses users");
        base.repeat(candidate,base.rate(),base.seed());
    }

    Report run(IntConsumer progress) {
        List<Point> points=new ArrayList<>();
        Network.Result[] sample=new Network.Result[2];
        int done=0;
        for(int rate:rates) for(int branch=0;branch<2;branch++){
            double low=Double.POSITIVE_INFINITY,high=0,throughput=0,error=0;
            int successes=0;
            boolean passes=true;
            for(int i=0;i<repeats;i++){
                var scenario=base.repeat(branch==0?base.route():candidate,rate,base.seed()+i);
                var result=new Network(scenario).run();
                if(rate==base.rate()&&i==0) sample[branch]=result;
                if(result.completed()>0){
                    successes++;
                    low=Math.min(low,result.p95());
                    high=Math.max(high,result.p95());
                }
                passes&=objective.passes(result);
                throughput+=result.throughput();
                error+=100d*(result.failed()+result.rejected())/base.count();
                progress.accept(++done*100/(2*rates.size()*repeats));
            }
            points.add(new Point(branch==0?"Baseline":"Candidate",rate,successes==0?0:low,high,
                throughput/repeats,error/repeats,passes,successes));
        }
        return new Report(points,sample[0],sample[1]);
    }
}
