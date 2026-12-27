#requires -Version 7.3
[CmdletBinding()]
param([Parameter(Mandatory)][ValidatePattern('^[0-9]+\.[0-9]+\.[0-9]+(-rc\.[0-9]+)?$')][string]$Version)
$ErrorActionPreference='Stop'
$PSNativeCommandUseErrorActionPreference=$true
Set-Location (Split-Path $PSScriptRoot)
if (git tag --list "v$Version") { throw 'This release tag already exists.' }
if (git status --porcelain -- VERSION pom.xml web/package.json web/package-lock.json) { throw 'Save pending version edits before continuing.' }
$current=(Get-Content VERSION -Raw).Trim()
$pom=Get-Content pom.xml -Raw
$previous="<artifactId>tracelens</artifactId><version>$current</version>"
if (!$pom.Contains($previous)) { throw 'Maven version drift' }
Push-Location web
try {
    npm.cmd version $Version --no-git-tag-version --ignore-scripts
} finally { Pop-Location }
$pom.Replace($previous,"<artifactId>tracelens</artifactId><version>$Version</version>") | Set-Content -NoNewline pom.xml
Set-Content VERSION $Version
