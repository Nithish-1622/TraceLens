#requires -Version 5.1
[CmdletBinding()]
param([ValidateSet('Init','Build','Start','Stop','Test','Compose','Down')][string]$Action='Start')
$ErrorActionPreference='Stop'
function Assert-TraceExit([string]$tool) {
    if ($LASTEXITCODE -ne 0) { throw "$tool failed with exit code $LASTEXITCODE" }
}
Set-Location $PSScriptRoot
function Invoke-TraceBuild {
    $version=(Get-Content VERSION -Raw).Trim()
    if (([xml](Get-Content pom.xml -Raw)).project.version -ne $version -or
        (Get-Content web/package.json -Raw | ConvertFrom-Json).version -ne $version) {
        throw 'Version mismatch'
    }
    Push-Location web
    try {
        npm.cmd ci
        Assert-TraceExit 'npm.cmd'
        npm.cmd test
        Assert-TraceExit 'npm.cmd'
        npm.cmd run build
        Assert-TraceExit 'npm.cmd'
    } finally { Pop-Location }
    & .\mvnw.cmd clean verify
    Assert-TraceExit '.\mvnw.cmd'
    New-Item -ItemType Directory -Force target/demo | Out-Null
    javac --release 21 -d target/demo demo/Checkout.java
    Assert-TraceExit 'javac'
    $ProgressPreference = 'SilentlyContinue'
    if ($PSVersionTable.PSEdition -eq 'Desktop') {
        [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    }
    Invoke-WebRequest -UseBasicParsing 'https://repo.maven.apache.org/maven2/io/opentelemetry/javaagent/opentelemetry-javaagent/2.15.0/opentelemetry-javaagent-2.15.0.jar' -OutFile target/demo/agent.jar
    if ((Get-FileHash target/demo/agent.jar).Hash -ne '7ecffb5fdda5d2e0fd0125abaffa218146a23dc2402d5c7b30cf5a2f2c3ff241') {
        Remove-Item target/demo/agent.jar
        throw 'Agent integrity check failed'
    }
}
function New-TraceSecret {
    $buffer = New-Object byte[] 32
    $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
    try { $rng.GetBytes($buffer) } finally { $rng.Dispose() }
    return [BitConverter]::ToString($buffer).Replace('-', '')
}
function Initialize-TraceConfig {
    if (!(Test-Path .env)) {
        $lines=foreach ($name in 'LENS_PASSWORD','INGEST_TOKEN','DB_PASSWORD') {
            $secret=New-TraceSecret
            "$name=$secret"
        }
        New-Item .env -ItemType File -Value ($lines -join "`n") | Out-Null
    }
    foreach ($line in Get-Content .env) {
        if ($line -match '^(LENS_PASSWORD|DB_PASSWORD|INGEST_TOKEN|PORT|DB_URL|DB_USER|LENS_PROJECT|LENS_ENV|VIEWER_PASSWORD|INGEST_PREVIOUS)=(.+)$') {
            Set-Item "Env:$($Matches[1])" $Matches[2]
        }
    }
    if (!$env:PORT) { $env:PORT='8080' }
    if (!$env:LENS_PASSWORD -or !$env:DB_PASSWORD -or !$env:INGEST_TOKEN) { throw 'Missing .env credentials' }
    $env:BASE_URL="http://127.0.0.1:$env:PORT"
}
function Start-TraceJava([string]$name,[string[]]$arguments) {
    $process=Start-Process -FilePath java.exe -ArgumentList $arguments -PassThru -WindowStyle Hidden -RedirectStandardOutput "target/$name.log" -RedirectStandardError "target/$name.err.log"
    "$($process.Id) $($process.StartTime.ToUniversalTime().Ticks)" | Add-Content .tracelens-pids
}
function Stop-TraceJava {
    if (Test-Path .tracelens-pids) {
        foreach ($entry in Get-Content .tracelens-pids) {
            $number,$started=$entry.Split(' ')
            $process=Get-Process -Id $number -ErrorAction SilentlyContinue
            if ($process -and $process.ProcessName -eq 'java' -and $process.StartTime.ToUniversalTime().Ticks -eq [long]$started) {
                Stop-Process -InputObject $process
            }
        }
        Remove-Item .tracelens-pids
    }
}
if ($Action -eq 'Stop') { Stop-TraceJava; return }
if ($Action -eq 'Down') {
    docker compose down
    Assert-TraceExit 'docker'
    return
}
if ($Action -in 'Build') {
    if (Test-Path .tracelens-pids) { throw 'Stop the running instance before rebuilding.' }
    Invoke-TraceBuild
    return
}
Initialize-TraceConfig
if ($Action -eq 'Init') {
    Write-Host 'Configuration ready. Set DB_URL, DB_USER and DB_PASSWORD in .env for native PostgreSQL.'
    return
}
if ($Action -eq 'Test') {
    Push-Location web
    try {
        npx.cmd playwright install chromium
        Assert-TraceExit 'npx.cmd'
        npx.cmd playwright test workflow.spec.js
        Assert-TraceExit 'npx.cmd'
    } finally { Pop-Location }
    return
}
if (!(Test-Path target/tracelens.jar)) { Invoke-TraceBuild }
if ($Action -eq 'Compose') {
    docker compose up -d
    Assert-TraceExit 'docker'
    return
}
if (Test-Path .tracelens-pids) { throw 'Run Stop before restarting.' }
if (!$env:DB_URL) { throw 'Set DB_URL, DB_USER and DB_PASSWORD for your local PostgreSQL database in .env, or run Compose.' }
$env:SERVER_ADDRESS='127.0.0.1'
$env:SERVER_PORT=$env:PORT
$env:DEMO_URL='http://127.0.0.1:19001'
try {
    Start-TraceJava app @('-jar','target/tracelens.jar')
    Remove-Item Env:DB_PASSWORD,Env:VIEWER_PASSWORD,Env:INGEST_PREVIOUS -ErrorAction SilentlyContinue
    $env:OTEL_EXPORTER_OTLP_ENDPOINT=$env:BASE_URL
    $env:OTEL_EXPORTER_OTLP_HEADERS="x-lens-key=$env:INGEST_TOKEN"
    $env:OTEL_LOGS_EXPORTER='none'
    $env:OTEL_METRICS_EXPORTER='none'
    $env:OTEL_BSP_SCHEDULE_DELAY='500'
    $operatorSecret=$env:LENS_PASSWORD
    Remove-Item Env:LENS_PASSWORD
    foreach ($service in 'inventory 19003 -','payments 19004 -','orders 19002 127.0.0.1:19003,127.0.0.1:19004','gateway 19001 127.0.0.1:19002') {
        $name,$portNumber,$children=$service.Split(' ')
        $env:OTEL_SERVICE_NAME=$name
        Start-TraceJava $name @('-Xmx128m','-javaagent:target/demo/agent.jar','-cp','target/demo','Checkout',$portNumber,$name,$children)
    }
    $auth=[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes("operator:$operatorSecret"))
    foreach ($attempt in 1..90) {
        Start-Sleep 2
        try {
            $result=Invoke-RestMethod "$env:BASE_URL/api/checkout" -Headers @{Authorization="Basic $auth"} -ContentType application/json -Method Post -Body '{"timeout":false}' -TimeoutSec 8
            if ($result.status -eq 200) { Write-Host "Ready at $env:BASE_URL"; return }
        } catch { continue }
    }
    throw 'Startup failed. Inspect target/*.log.'
} catch { Stop-TraceJava; throw }
