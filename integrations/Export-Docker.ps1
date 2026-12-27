#requires -Version 7.3
param([Parameter(Mandatory)][ValidatePattern('^[a-zA-Z0-9._-]+$')][string]$Project)
$ErrorActionPreference='Stop'
$PSNativeCommandUseErrorActionPreference=$true
$services=docker ps --filter "label=com.docker.compose.project=$Project" --format '{{.Label "com.docker.compose.service"}}'
$nodes=@($services | Where-Object { $_ -match '^[a-zA-Z0-9._-]{1,80}$' } | Group-Object | ForEach-Object {
    @{name=$_.Name; replicas=$_.Count}
})
if (!$nodes.Count) { throw 'No running Compose services found.' }
@{format='docker';services=$nodes} | ConvertTo-Json -Depth 4
