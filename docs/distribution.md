# Windows release archive

Download the release ZIP and checksum from the same GitHub prerelease page. Compare the digest with Get-FileHash before extracting into a new folder. Do not overlay an existing installation. The Windows package contains the compiled application and demo agent. A source checkout is required only for rebuilding.

```powershell
Get-FileHash .\TraceLens-Windows-v1.0.0-rc.1.zip
Expand-Archive .\TraceLens-Windows-v1.0.0-rc.1.zip -DestinationPath .\TraceLens
Set-Location TraceLens
```

Install Java 21 on PATH, PowerShell 7.4 or newer and PostgreSQL. Follow the .env and dedicated database instructions in README.md. Run `pwsh -File .\TraceLens.ps1 Start`. Confirm the header identifies the intended project, environment and release. Use Stop before changing binaries, credentials or port assignments. The Compose option requires Docker Desktop with Linux containers and does not require a separate database server.

To run the optional browser tests, install Node 24 and run `npm.cmd ci --prefix web` before Test. Tests generate requests and records. Only run them against an isolated demonstration database.

The checksum detects download corruption. It does not replace trusted distribution or publisher signing. The package is unsigned and intended for pre-production evaluation.
