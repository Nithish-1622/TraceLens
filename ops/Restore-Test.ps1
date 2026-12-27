#requires -Version 7.3
[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$Archive,
    [string]$User='postgres',
    [int]$Port=5432
)
$ErrorActionPreference='Stop'
$PSNativeCommandUseErrorActionPreference=$true
$testName='lens_restore_'+[guid]::NewGuid().ToString('N')
$connection=@('--host=127.0.0.1',"--port=$Port","--username=$User")
createdb @connection $testName
Write-Host "Restoring to separate database $testName"
pg_restore @connection --dbname=$testName --exit-on-error --no-owner --no-acl $Archive
psql @connection --dbname=$testName -v ON_ERROR_STOP=1 -c 'select project,environment,(select count(*) from span) spans,(select count(*) from forecast) forecasts from workspace'
