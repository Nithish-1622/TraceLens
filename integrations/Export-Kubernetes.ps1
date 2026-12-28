#requires -Version 7.3
param([Parameter(Mandatory)][ValidatePattern('^[a-z0-9-]+$')][string]$Namespace)
$ErrorActionPreference='Stop'
$PSNativeCommandUseErrorActionPreference=$true
$rows=kubectl get deployments --namespace $Namespace -o 'custom-columns=NAME:.metadata.name,READY:.status.readyReplicas,VERSION:.metadata.generation' --no-headers
$nodes=@(foreach ($row in $rows) {
    $parts=$row.Trim() -split '\s+'
    if ($parts.Length -eq 3) {
        @{name=$parts[0]; replicas=if ($parts[1] -eq '<none>'){0}else{[int]$parts[1]}; generation=[int]$parts[2]}
    }
})
@{format='kubernetes';services=$nodes} | ConvertTo-Json -Depth 4
