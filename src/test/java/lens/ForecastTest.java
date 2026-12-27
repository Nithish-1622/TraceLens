package lens;

import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import org.junit.jupiter.api.Test;

class ForecastTest {
    @Test void pairs() {
        var scenario=new Scenario(RouteTest.pair(),Workload.POISSON,50,500,1,0,17);
        var progress=new ArrayList<Integer>();
        var r=new Sweep(scenario,scenario.route(),new Objective(100,1,95),List.of(50,100),5).run(progress::add);
        assertEquals(4,r.points().size());
        assertEquals(r.baseline(),r.candidate());
        assertEquals(100,progress.getLast());
        assertTrue(r.points().getFirst().low()<r.points().getFirst().high());
    }
    @Test void limits() {
        var scenario=new Scenario(RouteTest.pair(),Workload.CLOSED,50,500,1,0,17);
        for(int repeats:new int[]{1,3,11})assertThrows(IllegalArgumentException.class,()->
            new Sweep(scenario,scenario.route(),new Objective(100,1,95),List.of(50,100),repeats));
    }
    @Test void empty() {
        var result=new Network.Result(0,1,0,0,0,0,List.of(),List.of());
        assertFalse(new Objective(100,100,100).passes(result));
    }
}
