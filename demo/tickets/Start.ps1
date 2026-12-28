#Requires -Version 7.4
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$oldToken = $env:INGEST_TOKEN
$oldLens = $env:TICKET_LENS
Push-Location $PSScriptRoot
try {
    if (!(Test-Path ../../.env)) { throw 'Start TraceLens natively first to create the root .env.' }
    $port = 8080
    $token = $null
    foreach ($line in Get-Content ../../.env) {
        if ($line -match '^INGEST_TOKEN=(.+)$') { $token = $Matches[1] }
        if ($line -match '^PORT=(\d+)$') { $port = [int]$Matches[1] }
    }
    if (!$token) { throw 'Missing INGEST_TOKEN in .env' }
    if (!(Test-Path .venv/Scripts/python.exe)) { py -3.12 -m venv .venv }
    & ./.venv/Scripts/python.exe -m pip install -r requirements.txt
    docker compose -f kafka.yaml up -d
    $env:TICKET_LENS = "http://127.0.0.1:$port"
    $env:INGEST_TOKEN = $token
    Write-Host "Open $env:TICKET_LENS/?workspace&tickets after the broker starts. Press Ctrl+C to stop the companion."
    & ./.venv/Scripts/python.exe booking.py
} finally {
    $env:INGEST_TOKEN = $oldToken
    $env:TICKET_LENS = $oldLens
    Pop-Location
}
