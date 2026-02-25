#!/usr/bin/env pwsh
# Sync settings from env.txt to settings.local.json
# MAIS+ Framework v3.1 - CROSS-PLATFORM CONFIGURABLE PATHS
#
# Usage:
#   .claude/scripts/sync-settings.ps1
#   .claude/scripts/sync-settings.ps1 -EnvFile "C:\path\to\env.txt"
#   $env:MAIS_ENV_FILE = "C:\path\to\env.txt"; .claude/scripts/sync-settings.ps1

param(
    [string]$EnvFile = ""
)

$ErrorActionPreference = "Stop"

$ProjectRoot = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)

# Configurable env file path (priority: param > env var > default)
if ([string]::IsNullOrEmpty($EnvFile)) {
    if ($env:MAIS_ENV_FILE) {
        $EnvFile = $env:MAIS_ENV_FILE
    } else {
        # Default: try common locations
        $DefaultPaths = @(
            "C:\Proyectos\sec\env.txt",
            "$env:USERPROFILE\.mais\env.txt",
            "$env:USERPROFILE\.config\mais\env.txt"
        )
        foreach ($p in $DefaultPaths) {
            if (Test-Path $p) {
                $EnvFile = $p
                break
            }
        }
    }
}

$TemplateFile = Join-Path $ProjectRoot ".claude\settings.template.json"
$OutputFile = Join-Path $ProjectRoot ".claude\settings.local.json"

# Check env file exists
if ([string]::IsNullOrEmpty($EnvFile)) {
    Write-Error "Env file not specified and no default found.`nSet MAIS_ENV_FILE env var or use -EnvFile parameter."
    exit 1
}

if (-not (Test-Path $EnvFile)) {
    Write-Error "Env file not found: $EnvFile`n`nCreate one with this format:`n{`n  `"ANTHROPIC_BASE_URL`": `"https://...`",`n  `"ANTHROPIC_AUTH_TOKEN`": `"your-token`"`n}"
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

Write-Host "[OK] Settings synced: $OutputFile"
Write-Host "     Source: $EnvFile"
