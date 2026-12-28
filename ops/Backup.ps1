#requires -Version 7.3
[CmdletBinding()]
param(
    [Parameter(Mandatory)][ValidatePattern('^[A-Za-z0-9_]+$')][string]$Database,
    [Parameter(Mandatory)][string]$Destination,
    [string]$User='postgres',
    [int]$Port=5432
)
$ErrorActionPreference='Stop'
$PSNativeCommandUseErrorActionPreference=$true
if(Test-Path $Destination){ throw 'Choose a new backup path.' }
pg_dump --host=127.0.0.1 --port=$Port --username=$User --format=custom --file=$Destination --dbname=$Database
pg_restore --list $Destination | Out-Null
Get-FileHash $Destination
