# Demo performance validation

Start a dedicated demo instance and install k6. Run from the repository root in PowerShell 7.4+.

```powershell
pwsh -File .\benchmarks\Validate.ps1
pwsh -File .\benchmarks\Validate.ps1 -Calibrate
```

Each invocation writes target/validation.json and emits the measurements on stdout. The fixed-rate profile offers 3 requests/s over 20 seconds. Each response must include HTTP 200 for the synthetic checkout. The forecast uses four consecutive 20 ms stages with eight workers each and a fixed arrival stream. The measured client boundary includes authentication, network, instrumentation and scheduling. Calibration fits a separate empirical residual stage to 25 earlier requests, subtracting 80 ms and flooring at 0.001 ms. Calibration traffic has a separate metric tag from validation. This is an end-to-end residual model and cannot identify the resource causing the overhead.

## Recorded local trials

k6 v1.3.0, Linux cloud host, two CPU quota, Java 21 Docker Compose demo, HTTP Basic enabled. Each trial completed 61 iterations, no check failures or dropped iterations.

| Trial | Predicted P95 | Measured P95 | Absolute error | Relative error |
|---|---:|---:|---:|---:|
| Declared costs | 80.00 ms | 476.87 ms | 396.87 ms | 83.22% |
| Earlier 25-request fit | 248.16 ms | 227.86 ms | 20.30 ms | 8.91% |

The two validation windows differed substantially. Warm-up, local CPU contention and authentication can affect both. The second result cannot establish general accuracy or an improvement caused solely by fitting. The residual calibration is valid only for this workload boundary. Revalidate after changing traffic or infrastructure.

## Java scheduler benchmark

After a source build, run in PowerShell from the project root.

```powershell
javac -cp target/classes -d target/test-classes benchmarks/KernelBench.java
java -cp 'target/classes;target/test-classes' lens.KernelBench
```

The benchmark runs 10 warmups followed by 30 measured runs, each with 20,000 requests. It uses one eight-worker station, exponential 10 ms demand, 600 Poisson arrivals/s, 100 waiting slots and seed 42. Median and P95 measure host execution time separately from simulated latency.

At commit 88785b0, OpenJDK 21.0.13 on the two-processor cloud runtime measured a 99.846 ms median and 256.868 ms P95 during concurrent container startup. This is a contention sample, not a service objective. Use a quiet machine and multiple JVM forks before drawing performance conclusions.
