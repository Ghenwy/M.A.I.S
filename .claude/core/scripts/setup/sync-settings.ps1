#!/usr/bin/env pwsh
# Sync settings from env.txt to settings.local.json
# Usage: .claude/scripts/sync-settings.ps1

$ErrorActionPreference = "Stop"

$ProjectRoot = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$EnvFile = "C:\Proyectos\sec\env.txt"
$TemplateFile = Join-Path $ProjectRoot ".claude\settings.template.json"
$OutputFile = Join-Path $ProjectRoot ".claude\settings.local.json"

# Check env file exists
if (-not (Test-Path $EnvFile)) {
    Write-Error "Env file not found: $EnvFile"
    exit 1
}

# Read env values
$EnvContent = Get-Content $EnvFile -Raw
if ($EnvContent -match '"ANTHROPIC_BASE_URL":\s*"([^"]+)"') {
    $BaseUrl = $matches[1]
} else {
    Write-Error "ANTHROPIC_BASE_URL not found in env.txt"
    exit 1
}

if ($EnvContent -match '"ANTHROPIC_AUTH_TOKEN":\s*"([^"]+)"') {
    $AuthToken = $matches[1]
} else {
    Write-Error "ANTHROPIC_AUTH_TOKEN not found in env.txt"
    exit 1
}

# Read template and replace
$Template = Get-Content $TemplateFile -Raw
$Template = $Template -replace '__BASE_URL_FROM_ENV__', $BaseUrl
$Template = $Template -replace '__AUTH_TOKEN_FROM_ENV__', $AuthToken

# Write output
$Template | Out-File -FilePath $OutputFile -Encoding UTF8

Write-Host "Settings synced: $OutputFile"
