# Demo performance validation

Start a dedicated demo instance and install k6. Run from the repository root in PowerShell 7.4+.

```powershell
pwsh -File .\benchmarks\Validate.ps1
pwsh -File .\benchmarks\Validate.ps1 -Calibrate
```

Each invocation writes target/validation.json and emits the measurements on stdout. The fixed-rate profile offers 3 requests/s over 20 seconds. Each response must include HTTP 200 for the synthetic checkout. The forecast uses four consecutive 20 ms stages with eight workers each and a fixed arrival stream. The measured client boundary includes authentication, network, instrumentation and scheduling. Calibration fits a separate empirical residual stage to 25 earlier requests, subtracting 80 ms and flooring at 0.001 ms. Calibration traffic has a separate metric tag from validation. This is an end-to-end residual model and cannot identify the resource causing the overhead.
