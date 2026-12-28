#requires -Version 5.1
# Called from Start.ps1 in the ticket directory. Keep Kafka state across launches.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$archive = 'kafka_2.13-3.9.1.tgz'
$hash = '1EA204BA73411737A275429CA976D440F007FF0957B90B19BE41DC5A4BAE52617267769BE9F0B5791714D0B3C4C760605BD426FAEA39EDD90763585523FA2CFE'
$dir = '.broker/kafka_2.13-3.9.1'
if (!(Test-Path "$dir/libs/kafka_2.13-3.9.1.jar")) {
    New-Item -ItemType Directory -Force .broker | Out-Null
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    $url = "https://archive.apache.org/dist/kafka/3.9.1/$archive"
    Write-Host "Downloading $archive from Apache..."
    if (Get-Command curl.exe -ErrorAction SilentlyContinue) {
        curl.exe --fail --silent --show-error --max-time 180 --retry 1 --output ".broker/$archive" $url
        if ($LASTEXITCODE) { throw 'Kafka download failed' }
    } else {
        Invoke-WebRequest -UseBasicParsing $url -TimeoutSec 180 -OutFile ".broker/$archive"
    }
    if ((Get-FileHash ".broker/$archive" -Algorithm SHA512).Hash -ne $hash) { throw 'Kafka checksum mismatch' }
    tar.exe -xzf ".broker/$archive" -C .broker
    if ($LASTEXITCODE) { throw 'Kafka extraction failed' }
}
@'
process.roles=broker,controller
node.id=1
controller.quorum.voters=1@127.0.0.1:9093
listeners=PLAINTEXT://127.0.0.1:9092,CONTROLLER://127.0.0.1:9093
advertised.listeners=PLAINTEXT://127.0.0.1:9092
controller.listener.names=CONTROLLER
listener.security.protocol.map=CONTROLLER:PLAINTEXT,PLAINTEXT:PLAINTEXT
inter.broker.listener.name=PLAINTEXT
log.dirs=.broker/data
offsets.topic.replication.factor=1
transaction.state.log.replication.factor=1
transaction.state.log.min.isr=1
group.initial.rebalance.delay.ms=0
log.retention.hours=24
'@ | Set-Content -Encoding ASCII .broker/server.properties
if (!(Test-Path .broker/data/meta.properties)) {
    $id = [Convert]::ToBase64String([guid]::NewGuid().ToByteArray()).TrimEnd('=').Replace('+','-').Replace('/','_')
    & java.exe -cp "$dir/libs/*" kafka.tools.StorageTool format -t $id -c .broker/server.properties | Out-Host
    if ($LASTEXITCODE) { throw 'Kafka storage initialization failed' }
}
$process = Start-Process java.exe -PassThru -WindowStyle Hidden -ArgumentList @('-Xmx384m','-cp',"$dir/libs/*",'kafka.Kafka','.broker/server.properties') -RedirectStandardOutput .broker/server.log -RedirectStandardError .broker/error.log
foreach ($attempt in 1..60) {
    Start-Sleep 1
    if ($process.HasExited) { throw 'Kafka exited. Check ports 9092 and 9093 and .broker/error.log.' }
    $client = New-Object Net.Sockets.TcpClient
    try {
        $client.Connect('127.0.0.1',9092)
        return $process
    } catch [Net.Sockets.SocketException] {
        continue
    } finally { $client.Dispose() }
}
Stop-Process -InputObject $process
throw 'Kafka readiness timeout'
