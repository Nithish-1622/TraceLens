package lens;

import jakarta.validation.constraints.*;
import java.util.*;

final class Simulation {
    record Model(@Min(1) @Max(128) int replicas, @Min(1) @Max(10000) int serviceMs,
                 @Min(1) @Max(128) int connections, @Min(1) @Max(10000) int databaseMs,
                 @Min(0) @Max(100) int cachePercent) {}
    record Result(double p50, double p95, double p99, double throughput, double serviceUtil,
                  double databaseUtil, int completed, double durationMs) {}
    private record Event(double time, int request, int stage) {}

    // Reservations are made in arrival order. The first available server takes the next job.
    private static class Pool {
        final PriorityQueue<Double> available = new PriorityQueue<>();
        double busy;
        Pool(int capacity) {
            for(int i=0;i<capacity;i++) available.add(0d);
        }
        double reserve(double arrival,double cost) {
            double end = Math.max(available.remove(),arrival)+cost;
            available.add(end);
            busy += cost;
            return end;
        }
        double utilization(double duration) { return busy / duration / available.size(); }
    }

    static Result run(Model m, int rate, int count, long seed) {
        var service = new Pool(m.replicas);
        var db = new Pool(m.connections);
        var arrivals = new SplittableRandom(seed);
        var cache = arrivals.split();
        var events = new PriorityQueue<>(Comparator.comparingDouble(Event::time)
            .thenComparingInt(Event::stage).thenComparingInt(Event::request));
        double[] starts = new double[count], latency = new double[count];
        boolean[] hits = new boolean[count];
        for (int i=0;i<count;i++) {
            if (i>0) starts[i]=starts[i-1]-Math.log1p(-arrivals.nextDouble())*1000/rate;
            hits[i]=cache.nextInt(100)<m.cachePercent;
            events.add(new Event(starts[i],i,0));
        }
        double clock=0;
        while (!events.isEmpty()) {
            Event e = events.remove();
            clock=e.time;
            int i=e.request;
            switch(e.stage) {
                case 0 -> events.add(new Event(service.reserve(clock,m.serviceMs),i,1));
                case 1 -> events.add(new Event(hits[i]?clock:db.reserve(clock,m.databaseMs),i,2));
                case 2 -> latency[i]=clock-starts[i];
            }
        }
        Arrays.sort(latency);
        return new Result(latency[(count-1)/2], latency[(int)Math.ceil(.95*count)-1],
            latency[(int)Math.ceil(.99*count)-1], count*1000/clock, service.utilization(clock),
            db.utilization(clock), count, clock);
    }
}
