package lens;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
class ArchitecturesTest {
    @Test void snapshotIsolation(){
        var original=new Architectures.Draft("Initial",null,null,RouteTest.pair());
        var fork=new Architectures.Draft("Scale",1L,null,original.route().scale("a",4));
        assertEquals(1,original.route().steps().getFirst().workers());
        assertEquals(4,fork.route().steps().getFirst().workers());
        assertThrows(IllegalArgumentException.class,()->new Architectures.Draft("bad",null,"!",original.route()));
    }
}
