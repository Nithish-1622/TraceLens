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
}
