package lens;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
class WorkloadTest {
    @Test void spacing() {
        assertEquals(100,Workload.BURST.interval(10,50,100,null));
        assertEquals(0,Workload.BURST.interval(9,50,100,null));
        assertTrue(Workload.RAMP.interval(1,50,100,null)>Workload.RAMP.interval(49,50,100,null));
    }
}
