package lens;

import java.util.SplittableRandom;
import java.util.List;

enum Demand {
    FIXED, UNIFORM, EXPONENTIAL, LOG_NORMAL, EMPIRICAL;

    double sample(double mean, List<Double> samples, SplittableRandom rng) {
        return switch (this) {
            case FIXED -> mean;
            case UNIFORM -> mean * (.5 + rng.nextDouble());
            case EXPONENTIAL -> -mean * Math.log1p(-rng.nextDouble());
            case LOG_NORMAL -> mean * Math.exp(.5 * rng.nextGaussian() - .125);
            case EMPIRICAL -> samples.get(rng.nextInt(samples.size()));
        };
    }
}
