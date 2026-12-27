package lens;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class SimulationTest {
    @Test void cacheBypassesDatabase() {
        var hit = Simulation.run(new Simulation.Model(1,10,1,30,100),1,1,21);
        assertEquals(10,hit.p95());
        assertEquals(0,hit.databaseUtil());
        assertEquals(40,Simulation.run(new Simulation.Model(1,10,1,30,0),1,1,21).p95());
    }

    @Test void saturationAndDeterminism() {
        var model = new Simulation.Model(1,10,2,1,0);
        var result = Simulation.run(model,1000,10000,42);
        assertEquals(result,Simulation.run(model,1000,10000,42));
        assertEquals(100,result.throughput(),0.1);
        assertTrue(result.serviceUtil() <= 1 && result.serviceUtil() > .99);
        assertTrue(result.p50() <= result.p95() && result.p95() <= result.p99());
        assertTrue(Simulation.run(new Simulation.Model(4,10,2,1,0),1000,10000,42).p95()<result.p95());
    }
}
