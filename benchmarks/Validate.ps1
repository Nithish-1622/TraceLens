#requires -Version 7.3
param([switch]$Calibrate)
$ErrorActionPreference='Stop'
$PSNativeCommandUseErrorActionPreference=$true
Set-Location (Split-Path $PSScriptRoot)
foreach ($line in Get-Content .env) {
    if ($line -match '^(LENS_PASSWORD|PORT)=(.+)$') { Set-Item "Env:$($Matches[1])" $Matches[2] }
}
$env:CALIBRATE=if ($Calibrate) {'1'} else {'0'}
New-Item -ItemType Directory -Force target | Out-Null
k6 run --quiet benchmarks/checkout.js
