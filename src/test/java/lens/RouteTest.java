package lens;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import java.util.*;
class RouteTest {
    static Station station(String name) {
        return new Station(name,Station.Kind.SERVICE,Station.Source.DECLARED,1,10,100,
                Demand.FIXED,List.of(),0,0);
    }
    static Route pair() {return new Route(List.of(station("b"),station("a")),List.of("a>b"),"a");}

    @Test void rejectInvalidGraphs() {
        for (var links:List.of(List.of("a>b","b>a"),List.of("a>x"),List.of("a>b","a>b"),List.of("b>b")))
            assertThrows(IllegalArgumentException.class,()->new Route(pair().nodes(),links,"a"));
    }

    @Test void immutableFork() {
        var graph=pair();
        var fork=graph.scale("a",3);
        assertEquals(3,fork.steps().getFirst().workers());
        assertEquals(1,graph.steps().getFirst().workers());
        assertThrows(UnsupportedOperationException.class,()->graph.nodes().clear());
    }
}
