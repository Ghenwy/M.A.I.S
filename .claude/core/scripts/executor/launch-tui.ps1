# MAIS+ TUI Launcher - Auto-detects platform and opens dashboard
# Usage: powershell -File .claude/core/scripts/executor/launch-tui.ps1

$scriptPath = Join-Path $PSScriptRoot "tui-dashboard.js"

# Detect if running in PowerShell ISE or similar (no new window needed)
$inNewWindow = $true
if ($env:MAIS_TUI_INLINE -eq "1") { $inNewWindow = $false }

if ($inNewWindow) {
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "node '$scriptPath'"
} else {
    node $scriptPath --inline
}
