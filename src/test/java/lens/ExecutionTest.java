package lens;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import java.util.*;
import static lens.Execution.Mode.*;
import static lens.Execution.Routing.*;

class ExecutionTest {
    private final Route tree=new Route(List.of("a","b","c").stream().map(RouteTest::station).toList(),List.of("a>b","a>c"),"a");
    private Network.Result run(Route r,Execution.Mode mode,int count,int retries,int deadline){
        return new Network(new Scenario(r,Workload.FIXED,100,count,1,0,42,
             new Execution(mode,retries,deadline,LEAST_BUSY))).run();
    }
    @Test void callerWaitsForLastChild(){
        assertEquals(30,run(tree,SEQUENTIAL,1,0,0).p95());
        var parallel=run(tree,PARALLEL,1,0,0);
        assertEquals(20,parallel.p95());
        assertEquals(1,parallel.resources().getFirst().utilization());
        assertEquals(10,run(tree,ASYNC,1,0,0).p95());
        assertThrows(IllegalArgumentException.class,()->run(tree,PIPELINE,1,0,0));
    }
    @Test void deadlinesDrainAndConserve(){
        var r=run(tree,PARALLEL,100,0,15);
        assertEquals(100,r.failed());
        assertTrue(r.resources().stream().allMatch(s->s.utilization()<=1.00001));
        assertEquals(r.duration(),r.frames().getLast().time());
        assertEquals(100,r.frames().stream().mapToInt(Network.Frame::losses).sum());
    }
    @Test void retryAndReplicaLimits(){
        var node=new Station("a",Station.Kind.SERVICE,Station.Source.DECLARED,1,10,100,Demand.FIXED,List.of(),0,100,2);
        var result=run(new Route(List.of(node),List.of(),"a"),PARALLEL,10,1,0);
        assertEquals(10,result.failed());
        assertEquals(20,result.resources().getFirst().visits());
        assertTrue(result.frames().stream().anyMatch(f->f.replica()==2));
    }
    @Test void boundedHistoryIncludesTail(){
        var r=run(tree,PARALLEL,3000,0,0);
        assertEquals(r.duration(),r.frames().getLast().time());
        assertEquals(r.completed(),r.frames().stream().mapToInt(Network.Frame::completed).sum());
        assertTrue(r.frames().size()<=250);
        assertTrue(r.frames().stream().mapToInt(Network.Frame::events).sum()>3000);
    }
    @Test void objectivesUseCompletedThroughputAndPerReplicaPeak(){
        var r=run(tree,PARALLEL,50,0,0);
        assertTrue(new Objective(10000,100,100,1.0,100).passes(r));
        assertFalse(new Objective(10000,100,100,1000.0,100).passes(r));
        assertFalse(new Objective(10000,100,100,1.0,0).passes(r));
        assertTrue(r.p50()<=r.p95()&&r.p95()<=r.p99());
    }
    @Test void rejectsSharedChildAndPipelineFork(){
        var graph=new Route(tree.nodes(),List.of("a>b","a>c","b>c"),"a");
        assertThrows(IllegalArgumentException.class,()->run(graph,PARALLEL,1,0,0));
    }
}
