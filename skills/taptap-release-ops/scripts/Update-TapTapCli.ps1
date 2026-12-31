# Run once before the first TapTap CLI operation of a task. No game commands.
[CmdletBinding()]
param([switch]$CheckOnly)

$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $false
$result = [ordered]@{
    state = 'unknown'; before = $null; latest = $null; current = $null
    contract = $null; embedded = $null; globalSyncRecord = $null
    cli = $null; errorType = $null
}

function Invoke-TapTapJson([string[]]$Arguments) {
    $raw = & $result.cli @Arguments 2>$null
    $code = $LASTEXITCODE
    $response = ($raw -join [Environment]::NewLine) | ConvertFrom-Json
    if ($code -ne 0 -or $response.ok -ne $true) {
        if ($response.error.type -match '^[a-z_]{1,48}$') {
            $result.errorType = $response.error.type
        }
        throw 'CLI request failed'
    }
    return $response
}

function Read-TapTapVersion {
    $info = (Invoke-TapTapJson @('version')).data
    if ($info.name -ne '@taptap/cli' -or !$info.version) { throw 'Unexpected CLI' }
    $result.current = $info.version
    $result.contract = $info.contract
}

$lock = [Threading.Mutex]::new($false, 'Local\TapTapGameOpsCliUpdate')
$held = $false
$exitCode = 1
try {
    try { $held = $lock.WaitOne(15000) }
    catch [Threading.AbandonedMutexException] { $held = $true }
    if (!$held) { $result.state = 'busy'; throw 'Concurrent update' }

    $result.state = 'cli_not_found'
    $result.cli = (Get-Command taptap-cli -CommandType Application -ErrorAction Stop | Select-Object -First 1).Source
    $result.state = 'version_failed'
    Read-TapTapVersion
    $result.before = $result.current
    $result.state = 'check_failed'
    $check = Invoke-TapTapJson @('update','--check','--json')
    if ($check.current_version -ne $result.before -or !$check.latest_version) {
        throw 'Inconsistent update response'
    }
    $result.latest = $check.latest_version
    $outcome = 'current'
    if ($result.before -ne $result.latest) {
        $result.state = 'channel_or_version_mismatch'
        if ($result.latest -notmatch '^\d+\.\d+\.\d+$' -or
            $result.before -notmatch '^\d+\.\d+\.\d+$' -or
            [version]$result.latest -le [version]$result.before -or
            $check.action -ne 'update_available') { throw 'No stable upgrade' }
        $outcome = 'update_available'
        if (!$CheckOnly) {
            $result.state = 'manual_update'
            if ($check.diagnostics.can_auto_update -ne $true) { throw 'Unsupported installer' }
            $result.state = 'update_failed'
            $result.current = $null
            try { $null = Invoke-TapTapJson @('update','--json') }
            finally { Read-TapTapVersion }
            $result.state = 'version_mismatch'
            if ($result.current -ne $result.latest) { throw 'Verify actual installation' }
            $outcome = 'updated'
        }
    }

    $result.state = 'skills_check_failed'
    $skills = (Invoke-TapTapJson @('skills','status','--json')).data
    $result.embedded = $skills.embedded.version
    $result.globalSyncRecord = $skills.global_agent_skills.version
    if ($skills.embedded.available -ne $true -or $result.embedded -ne $result.current) {
        throw 'Embedded skills unavailable'
    }
    if ($skills.global_agent_skills.managed -and $result.globalSyncRecord -ne $result.current) {
        $result.state = 'skills_out_of_sync'
        throw 'Global skill sync incomplete'
    }
    $result.state = $outcome
    $exitCode = 0
} catch {
    if (!$result.errorType) { $result.errorType = $_.Exception.GetType().Name }
} finally {
    if ($held) { $lock.ReleaseMutex() }
    $lock.Dispose()
}
$result | ConvertTo-Json -Compress
exit $exitCode
