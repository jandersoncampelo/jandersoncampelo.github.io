# Requires PowerShell 7+, Node 22+, npm-installed cf and gh.
[CmdletBinding()]
param(
    [ValidateSet('Audit','Apply','Rollback')][string]$Mode = 'Audit',
    [string]$StateDirectory = (Join-Path $HOME '.jc-domain-cutover'),
    [string]$ApprovePlan,
    [switch]$ConfirmOwnershipVerified,
    [switch]$ConfirmRollback
)
$ErrorActionPreference = 'Stop'
if ($PSVersionTable.PSVersion.Major -lt 7) { throw 'Use PowerShell 7 (pwsh).' }
$npm = Get-Command npm -ErrorAction Stop
$root = (& $npm.Source root -g | Select-Object -Last 1).Trim()
if ($LASTEXITCODE -ne 0) { throw 'Cannot locate global npm packages.' }
$package = Join-Path $root 'cf'
$manifest = Get-Content (Join-Path $package 'package.json') -Raw | ConvertFrom-Json
$bin = if ($manifest.bin -is [string]) { $manifest.bin } else { $manifest.bin.cf }
if (-not $bin) { throw 'Cannot locate cf CLI entry point.' }
$entry = Join-Path $package $bin
$arguments = @((Join-Path $PSScriptRoot 'domain-cutover.mjs'), $Mode, $StateDirectory, $entry)
if ($ApprovePlan) { $arguments += @('--approve', $ApprovePlan) }
if ($ConfirmOwnershipVerified) { $arguments += '--ownership-verified' }
if ($ConfirmRollback) { $arguments += '--confirm-rollback' }
& node @arguments
if ($LASTEXITCODE -ne 0) { throw 'Domain cutover stopped. Inspect the local state and error before retrying.' }
