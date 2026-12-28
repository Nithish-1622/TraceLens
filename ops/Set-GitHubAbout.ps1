#requires -Version 7.3
# Run with GitHub CLI signed in as a repository administrator.
[CmdletBinding(SupportsShouldProcess)]
param()
$ErrorActionPreference='Stop'
$PSNativeCommandUseErrorActionPreference=$true
$repository='Nithish-1622/TraceLens'
$summary='Explore distributed systems in 2D and 3D, replay OpenTelemetry traces, investigate failures, and compare capacity plans with a Java discrete-event simulator.'
$homepage='https://tracelens-temp-preview.vercel.app/'
$topics='distributed-systems,opentelemetry,observability,digital-twin,discrete-event-simulation,capacity-planning,java,spring-boot,postgresql,react,typescript,threejs,windows'
if ($PSCmdlet.ShouldProcess($repository,'Update description, demo link and topics')) {
    gh repo edit $repository --description $summary --homepage $homepage --add-topic $topics
    gh repo view $repository --json description,homepageUrl,repositoryTopics
}
