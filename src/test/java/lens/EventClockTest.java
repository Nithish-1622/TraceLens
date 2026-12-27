package lens;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
class EventClockTest {
    @Test void ties() {
        var c=new EventClock();
        c.add(3,EventClock.Type.ENTER,4,0);
        c.add(3,EventClock.Type.ENTER,2,0);
        c.add(3,EventClock.Type.EXIT,1,0);
        assertEquals(1,c.next().request());
        assertEquals(4,c.next().request());
        assertThrows(IllegalStateException.class,()->c.add(2,EventClock.Type.EXIT,0,0));
    }
}
