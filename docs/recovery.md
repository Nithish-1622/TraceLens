# Backup and restore

Use PostgreSQL client tools of the same major version as the server. Run as an authorized database owner. Use a protected PostgreSQL password file or interactive prompt. Store dumps outside the repository on encrypted storage. Match the archive hash after transfer.

```powershell
pwsh -File .\ops\Backup.ps1 -Database tracelens -User tracelens -Destination D:\Backups\tracelens-before-upgrade.dump
pwsh -File .\ops\Restore-Test.ps1 -User postgres -Archive D:\Backups\tracelens-before-upgrade.dump
```

Restore-Test requires permission to create databases. It restores to a fresh, randomly named database and reports its workspace and counts. It leaves the restored database for inspection. Check sample traces and stored forecasts before switching a service. Apply your approved cleanup policy to expired drills and old archives. Spans expire after seven days in the live database. Backups do not expire automatically.

For rollback, stop the app, retain the failed installation, restore a pre-upgrade archive to a fresh database and configure the matching prior release with the original workspace identifiers and new connection settings. Confirm sign-in, the project label, the latest known version and one synthetic request before reconnecting exporters. Never assume an older binary can interpret a newer migration.
