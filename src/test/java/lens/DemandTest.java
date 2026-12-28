package lens;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import java.util.*;
class DemandTest {
    @Test void expectedDemand() {
        for (var d : Demand.values()) {
            var rng = new SplittableRandom(42);
            double sum=0;
            for(int i=0;i<100000;i++) sum+=d.sample(10,List.of(5d,15d),rng);
            assertEquals(10,sum/100000,.15,d.name());
        }
    }
}
