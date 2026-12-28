package lens;

import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import org.junit.jupiter.api.Test;

class NetworkTest {
    @Test void tandem() {
        var result=new Network(new Scenario(RouteTest.pair(),Workload.FIXED,100,100,1,0,1)).run();
        assertEquals(100,result.completed());
        assertEquals(20,result.p95());
        assertEquals(1010,result.duration());
    }
    @Test void closed() {
        var result=new Network(new Scenario(RouteTest.pair(),Workload.CLOSED,100,3,1,5,1)).run();
        assertEquals(70,result.duration());
        assertEquals(3,result.completed());
    }
    @Test void cache() {
        var cache=new Station("a",Station.Kind.CACHE,Station.Source.DECLARED,1,1,1,Demand.FIXED,List.of(),100,0);
        var route=new Route(List.of(cache,RouteTest.station("b")),List.of("a>b"),"a");
        var r=new Network(new Scenario(route,Workload.FIXED,10,2,1,0,1)).run();
        assertEquals(0,r.resources().getLast().visits());
        assertEquals(1,r.p95());
    }
    @Test void backpressure() {
        var node=new Station("a",Station.Kind.SERVICE,Station.Source.SIMULATED,1,10,0,Demand.FIXED,List.of(),0,100);
        var model=new Route(List.of(node),List.of(),"a");
        var r=new Network(new Scenario(model,Workload.BURST,10,10,1,0,1)).run();
        assertEquals(9,r.rejected());
        assertEquals(1,r.failed());
        assertEquals(0,r.completed());
    }
    @Test void profiles() {
        for(var profile:Workload.values()) for(int seed=0;seed<10;seed++){
            var scenario=new Scenario(RouteTest.pair(),profile,500,1000,15,5,seed);
            var r=new Network(scenario).run();
            assertEquals(r,new Network(scenario).run());
            assertTrue(r.resources().stream().allMatch(w->w.utilization()<=1.0000001));
            assertEquals(1000,r.completed()+r.failed()+r.rejected());
            assertTrue(r.frames().size()<=250);
        }
    }
    @Test void analytical() {
        var route=new Route(List.of(RouteTest.station("a")),List.of(),"a");
        var result=new Network(new Scenario(route,Workload.POISSON,50,20000,1,0,42)).run();
        // Mean waiting time rho*S/(2*(1-rho)) at rho=.5 and S=10 ms.
        assertEquals(5,result.resources().getFirst().meanWait(),.6);
    }
    @Test void cancel() {
        Thread.currentThread().interrupt();
        try {
            assertThrows(java.util.concurrent.CancellationException.class,
                ()->new Network(new Scenario(RouteTest.pair(),Workload.FIXED,10,100,1,0,0)).run());
        } finally { Thread.interrupted(); }
    }
}
