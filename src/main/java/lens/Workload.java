package lens;

import java.util.SplittableRandom;

enum Workload {
    FIXED, POISSON, BURST, RAMP, CLOSED;

    double interval(int index, int total, int rate, SplittableRandom rng) {
        double period = 1000d/rate;
        return switch(this) {
            case FIXED -> period;
            case POISSON -> -Math.log1p(-rng.nextDouble())*period;
            case BURST -> index%10 == 0 ? 10*period : 0;
            case RAMP -> period / (.1 + .9 * index / total);
            case CLOSED -> throw new IllegalStateException("Schedule on completion");
        };
    }
}
