#requires -Version 7.3
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot
foreach ($source in Get-ChildItem $root -Recurse -Filter '*.ps1' | Where-Object FullName -NotMatch 'node_modules|[\\/]target[\\/]') {
    $tokens=$null
    $errors=$null
    $null=[System.Management.Automation.Language.Parser]::ParseFile($source.FullName,[ref]$tokens,[ref]$errors)
    if ($errors.Count) { throw ($errors | Out-String) }
}
