package lens;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
class WorkersTest {
    @Test void waiting() {
        Workers w=new Workers(RouteTest.station("orders"));
        assertEquals(Workers.Admission.RUN,w.admit(0,0));
        for(int i=1;i<=100;i++) assertEquals(Workers.Admission.WAIT,w.admit(i,0));
        assertEquals(Workers.Admission.REJECT,w.admit(101,0));
        for(int i=1;i<=100;i++){w.start(1);assertEquals(i,w.release(i));}
        w.start(1);
        assertEquals(-1,w.release(101));
        assertEquals(50,w.stats(101).meanWait());
        assertEquals(1,w.stats(101).utilization());
        assertThrows(IllegalStateException.class,()->w.release(102));
    }
}
