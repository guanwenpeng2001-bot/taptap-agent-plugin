<#
.SYNOPSIS
  Install or update the TapTap Platform Full-Lifecycle Plugin & Skills for one or more AI Agents on Windows.
.EXAMPLE
  .\scripts\install.ps1 -Target antigravity
  .\scripts\install.ps1 -Target claude
  .\scripts\install.ps1 -Target codex
  .\scripts\install.ps1 -Target cursor
  .\scripts\install.ps1 -Target gemini
  .\scripts\install.ps1 -Target all
#>
[CmdletBinding()]
param(
  [ValidateSet('antigravity', 'claude', 'codex', 'cursor', 'gemini', 'opencode', 'all')]
  [string]$Target = 'antigravity'
)

$ErrorActionPreference = 'Stop'
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$skillsSrc = Join-Path $repoRoot 'skills'
$skillNames = Get-ChildItem -Path $skillsSrc -Directory | Select-Object -ExpandProperty Name

# Overlay-copy directory safely without removing root handles watched by running IDEs/agents on Windows.
function Copy-DirSafe([string]$SourceDir, [string]$DestDir) {
  New-Item -ItemType Directory -Force -Path $DestDir | Out-Null
  Get-ChildItem -Path $SourceDir -Recurse -Directory | ForEach-Object {
    $rel = $_.FullName.Substring($SourceDir.Length).TrimStart('\')
    New-Item -ItemType Directory -Force -Path (Join-Path $DestDir $rel) | Out-Null
  }
  Get-ChildItem -Path $SourceDir -Recurse -File | ForEach-Object {
    $rel = $_.FullName.Substring($SourceDir.Length).TrimStart('\')
    $targetFile = Join-Path $DestDir $rel
    if (Test-Path $targetFile) {
      $item = Get-Item $targetFile
      if ($item.IsReadOnly) { $item.IsReadOnly = $false }
    }
    Copy-Item -Path $_.FullName -Destination $targetFile -Force
  }
}

function Copy-SkillsTo([string]$DestSkillsDir) {
  New-Item -ItemType Directory -Force -Path $DestSkillsDir | Out-Null
  foreach ($s in $skillNames) {
    Copy-DirSafe (Join-Path $skillsSrc $s) (Join-Path $DestSkillsDir $s)
  }
  Write-Host "  Installed $($skillNames.Count) skills -> $DestSkillsDir" -ForegroundColor Green
}

function Install-Antigravity {
  $dst = Join-Path $env:USERPROFILE '.gemini\config\plugins\taptap'
  New-Item -ItemType Directory -Force -Path $dst | Out-Null
  Copy-Item (Join-Path $repoRoot 'plugin.json') (Join-Path $dst 'plugin.json') -Force
  Copy-Item (Join-Path $repoRoot 'README.md') (Join-Path $dst 'README.md') -Force
  if (Test-Path (Join-Path $repoRoot 'THIRD_PARTY_NOTICES.md')) { Copy-Item (Join-Path $repoRoot 'THIRD_PARTY_NOTICES.md') (Join-Path $dst 'THIRD_PARTY_NOTICES.md') -Force }
  Copy-DirSafe (Join-Path $repoRoot 'assets') (Join-Path $dst 'assets')
  Copy-DirSafe (Join-Path $repoRoot 'rules') (Join-Path $dst 'rules')
  if (Test-Path (Join-Path $repoRoot 'vendor')) { Copy-DirSafe (Join-Path $repoRoot 'vendor') (Join-Path $dst 'vendor') }
  Copy-SkillsTo (Join-Path $dst 'skills')
  Write-Host "[Antigravity] Installed native plugin -> $dst" -ForegroundColor Cyan
}

function Install-Claude {
  $dst = Join-Path $env:USERPROFILE '.claude\skills'
  Write-Host "[Claude Code] Installing skills..." -ForegroundColor Cyan
  Copy-SkillsTo $dst
  Write-Host "  Tip: You can also load this repo directly as a Claude Code plugin via .claude-plugin/plugin.json" -ForegroundColor DarkGray
}

function Install-Codex {
  $dst = Join-Path $env:USERPROFILE '.codex\skills'
  Write-Host "[OpenAI Codex] Installing skills..." -ForegroundColor Cyan
  Copy-SkillsTo $dst
}

function Install-Cursor {
  $dst = Join-Path $env:USERPROFILE '.cursor\skills'
  Write-Host "[Cursor] Installing skills..." -ForegroundColor Cyan
  Copy-SkillsTo $dst
  Write-Host "  Tip: Copy .cursor/rules/taptap.mdc into your game project's .cursor/rules/ for automatic routing." -ForegroundColor DarkGray
}

function Install-GeminiCli {
  $dst = Join-Path $env:USERPROFILE '.gemini\skills'
  Write-Host "[Gemini CLI] Installing skills..." -ForegroundColor Cyan
  Copy-SkillsTo $dst
}

function Install-OpenCode {
  $dst = Join-Path $env:USERPROFILE '.config\opencode\skills'
  Write-Host "[OpenCode] Installing skills..." -ForegroundColor Cyan
  Copy-SkillsTo $dst
}

switch ($Target) {
  'antigravity' { Install-Antigravity }
  'claude'      { Install-Claude }
  'codex'       { Install-Codex }
  'cursor'      { Install-Cursor }
  'gemini'      { Install-GeminiCli }
  'opencode'    { Install-OpenCode }
  'all' {
    Install-Antigravity
    Install-Claude
    Install-Codex
    Install-Cursor
    Install-GeminiCli
    Install-OpenCode
  }
}

Write-Host "`nDone! Optional CLI setup:" -ForegroundColor Yellow
Write-Host "  npm i -g @taptap/cli --registry=https://registry.npmmirror.com/"
Write-Host "  taptap-cli auth login --no-wait --json"
