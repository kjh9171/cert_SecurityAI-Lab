<#
.SYNOPSIS
  CERT SecurityAI Lab - KISA Windows Server technical vulnerability audit.

.DESCRIPTION
  READ-ONLY script. It only queries services, registry values, ACLs and network
  listeners with Get-* cmdlets, net accounts, auditpol /get and sc query.
  It does not change configuration, permissions, services or files.

  Output: standard JSON on stdout
    { "meta": { ... }, "results": [ { code, category, title, severity, status, evidence, remediation } ] }

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File cert_kisa_win_audit_2026.ps1 > result.json
#>

$ErrorActionPreference = 'SilentlyContinue'
$ScriptVersion = 'CERT-KISA-2026.1'

$results = [System.Collections.Generic.List[object]]::new()

function Add-Result {
    param(
        [string]$Code,
        [string]$Category,
        [string]$Title,
        [string]$Severity,
        [string]$Status,
        [string]$Evidence,
        [string]$Remediation
    )
    $results.Add([pscustomobject]@{
        code        = $Code
        category    = $Category
        title       = $Title
        severity    = $Severity
        status      = $Status
        evidence    = $Evidence
        remediation = $Remediation
    })
}

function Limit-Text {
    param([string]$Text, [int]$Max = 1000)
    if ([string]::IsNullOrEmpty($Text)) { return '' }
    $flat = $Text -replace "`r?`n", ' | '
    if ($flat.Length -gt $Max) { return $flat.Substring(0, $Max) }
    return $flat
}

function Test-Acl-Exposure {
    param([string]$Path)
    $acl = Get-Acl -Path $Path
    if ($null -eq $acl) { return $null }
    $allowed = @(
        $acl.Access |
        Where-Object {
            $_.AccessControlType -eq 'Allow' -and
            $_.IdentityReference -notmatch 'NT AUTHORITY\\(SYSTEM|LOCAL SERVICE|NETWORK SERVICE)|BUILTIN\\Administrators|NT SERVICE\\|S-1-5-18|S-1-5-32-544'
        }
    )
    return [pscustomobject]@{
        Owner   = $acl.Owner
        Sddl    = $acl.Sddl
        Exposed = @($allowed | ForEach-Object { "$($_.IdentityReference):$($_.FileSystemRights)" })
    }
}

# ── Environment ──────────────────────────────────────────────────────────────
$HostnameValue = if ($env:COMPUTERNAME) { $env:COMPUTERNAME } else { 'unknown' }
$IpValue = (
    Get-NetIPAddress -AddressFamily IPv4 |
    Where-Object { $_.IPAddress -ne '127.0.0.1' -and $_.PrefixOrigin -ne 'WellKnown' } |
    Select-Object -First 1
).IPAddress
if ([string]::IsNullOrEmpty($IpValue)) { $IpValue = 'unknown' }

$OsValue = (Get-CimInstance -ClassName Win32_OperatingSystem).Caption
if ([string]::IsNullOrEmpty($OsValue)) { $OsValue = [System.Environment]::OSVersion.VersionString }
$ScannedAt = (Get-Date).ToString('o')

# ── U-01 원격 접속 제한 (RDP) ────────────────────────────────────────────────
$rdpKey = 'HKLM:\System\CurrentControlSet\Control\Terminal Server'
$rdpDeny = (Get-ItemProperty -Path $rdpKey -Name 'fDenyTSConnections').fDenyTSConnections
$nlaKey = 'HKLM:\System\CurrentControlSet\Control\Terminal Server\WinStations\RDP-Tcp'
$nla = (Get-ItemProperty -Path $nlaKey -Name 'UserAuthentication').UserAuthentication
$rdpService = (Get-Service -Name 'TermService').Status
if ($rdpDeny -eq 0 -and $nla -eq 0) {
    Add-Result 'U-01' '계정관리' '원격 접속 제한 (RDP NLA)' 'CRITICAL' 'VULNERABLE' `
        "fDenyTSConnections=$rdpDeny, UserAuthentication=$nla, TermService=$rdpService" `
        'RDP를 사용해야 한다면 네트워크 수준 인증(NLA)을 활성화하고 허용 IP를 제한하세요.'
} elseif ($rdpDeny -eq 0) {
    Add-Result 'U-01' '계정관리' '원격 접속 제한 (RDP NLA)' 'CRITICAL' 'MANUAL' `
        "fDenyTSConnections=$rdpDeny, UserAuthentication=$nla, TermService=$rdpService" `
        'RDP가 허용되어 있습니다. NLA와 접속 허용 대역을 수동 확인하세요.'
} else {
    Add-Result 'U-01' '계정관리' '원격 접속 제한 (RDP NLA)' 'CRITICAL' 'SAFE' `
        "fDenyTSConnections=$rdpDeny (RDP 비활성), TermService=$rdpService" `
        '현재 RDP가 비활성화되어 있습니다.'
}

# ── U-02 패스워드 복잡성 ────────────────────────────────────────────────────
$netAccounts = net accounts 2>$null
$netText = Limit-Text ($netAccounts -join "`n") 1200
$minLength = 0
$complexity = 'unknown'
foreach ($line in $netAccounts) {
    if ($line -match 'Minimum password length|최소 암호 길이') {
        $digits = [regex]::Match($line, '\d+').Value
        if ($digits) { $minLength = [int]$digits }
    }
    if ($line -match 'Password complexity|암호 복잡성') {
        $complexity = $line.Trim()
    }
}
$lsaKey = 'HKLM:\SYSTEM\CurrentControlSet\Control\Lsa'
$complexityReg = (Get-ItemProperty -Path $lsaKey -Name 'PasswordComplexity').PasswordComplexity
if ($minLength -ge 8 -and ($complexityReg -eq 1 -or $complexity -match 'Enabled|사용')) {
    Add-Result 'U-02' '계정관리' '패스워드 복잡성 설정' 'HIGH' 'SAFE' "최소 길이=$minLength, $complexity, PasswordComplexity=$complexityReg" '현재 양호합니다. 정기적으로 정책을 검토하세요.'
} else {
    Add-Result 'U-02' '계정관리' '패스워드 복잡성 설정' 'HIGH' 'VULNERABLE' "최소 길이=$minLength, $complexity, PasswordComplexity=$complexityReg | $netText" '최소 8자 이상과 복잡성(영문·숫자·특수문자) 정책을 적용하세요.'
}

# ── U-03 계정 잠금 임계값 ───────────────────────────────────────────────────
$lockout = 'unknown'
foreach ($line in $netAccounts) {
    if ($line -match 'Lockout threshold|잠금 임계값') { $lockout = $line.Trim() }
}
$lockoutDigits = [regex]::Match($lockout, '\d+').Value
if ($lockoutDigits -and [int]$lockoutDigits -le 5) {
    Add-Result 'U-03' '계정관리' '계정 잠금 임계값 설정' 'HIGH' 'SAFE' $lockout '현재 양호합니다.'
} else {
    Add-Result 'U-03' '계정관리' '계정 잠금 임계값 설정' 'HIGH' 'VULNERABLE' "$lockout | $netText" '5회 이하 실패 시 계정이 잠기도록 정책을 설정하세요.'
}

# ── U-04 / U-07 / U-08 파일 권한 ─────────────────────────────────────────────
$samAcl = Test-Acl-Exposure 'C:\Windows\System32\config\SAM'
if ($null -eq $samAcl) {
    Add-Result 'U-04' '계정관리' '패스워드 파일 보호 (SAM)' 'HIGH' 'MANUAL' 'SAM ACL 조회 실패' '관리자 권한으로 수동 확인하세요.'
} elseif (@($samAcl.Exposed).Count -gt 0) {
    Add-Result 'U-04' '계정관리' '패스워드 파일 보호 (SAM)' 'HIGH' 'VULNERABLE' "Owner=$($samAcl.Owner); Exposed=$($samAcl.Exposed -join ',')" 'SAM 파일은 SYSTEM/Administrators만 접근하도록 권한을 제한하세요.'
} else {
    Add-Result 'U-04' '계정관리' '패스워드 파일 보호 (SAM)' 'HIGH' 'SAFE' "Owner=$($samAcl.Owner); non-privileged ACE 없음" '현재 양호합니다.'
}

$hostsAcl = Test-Acl-Exposure 'C:\Windows\System32\drivers\etc\hosts'
if ($null -eq $hostsAcl) {
    Add-Result 'U-07' '파일 및 디렉터리 관리' 'hosts 파일 권한' 'MEDIUM' 'MANUAL' 'hosts ACL 조회 실패' '수동 확인하세요.'
} elseif (@($hostsAcl.Exposed).Count -gt 0) {
    Add-Result 'U-07' '파일 및 디렉터리 관리' 'hosts 파일 권한' 'MEDIUM' 'VULNERABLE' "Owner=$($hostsAcl.Owner); Exposed=$($hostsAcl.Exposed -join ',')" 'hosts 파일은 Administrators/SYSTEM만 수정하도록 제한하세요.'
} else {
    Add-Result 'U-07' '파일 및 디렉터리 관리' 'hosts 파일 권한' 'MEDIUM' 'SAFE' "Owner=$($hostsAcl.Owner)" '현재 양호합니다.'
}

$winDirAcl = Test-Acl-Exposure 'C:\Windows\System32\config'
if ($null -eq $winDirAcl) {
    Add-Result 'U-08' '파일 및 디렉터리 관리' 'config 디렉터리 권한' 'HIGH' 'MANUAL' 'config ACL 조회 실패' '수동 확인하세요.'
} elseif (@($winDirAcl.Exposed).Count -gt 0) {
    Add-Result 'U-08' '파일 및 디렉터리 관리' 'config 디렉터리 권한' 'HIGH' 'VULNERABLE' "Owner=$($winDirAcl.Owner); Exposed=$($winDirAcl.Exposed -join ',')" 'System32\config 접근 권한을 최소화하세요.'
} else {
    Add-Result 'U-08' '파일 및 디렉터리 관리' 'config 디렉터리 권한' 'HIGH' 'SAFE' "Owner=$($winDirAcl.Owner)" '현재 양호합니다.'
}

# ── U-18 접속 IP 및 포트 제한 ────────────────────────────────────────────────
$sensitivePorts = @(21, 22, 23, 25, 110, 135, 139, 143, 445, 1433, 1521, 3306, 3389, 5432, 5900, 6379, 9200, 27017)
$listeners = Get-NetTCPConnection -State Listen |
    Where-Object { $_.LocalAddress -in @('0.0.0.0', '::') -and $sensitivePorts -contains $_.LocalPort } |
    Select-Object -ExpandProperty LocalPort -Unique
$profiles = Get-NetFirewallProfile
$firewallEnabled = @($profiles | Where-Object { $_.Enabled }).Count
$firewallText = ($profiles | ForEach-Object { "$($_.Name):$($_.Enabled)" }) -join ', '
if (@($listeners).Count -gt 0 -and $firewallEnabled -eq 0) {
    Add-Result 'U-18' '서비스관리' '접속 IP 및 포트 제한' 'HIGH' 'VULNERABLE' "Listen=$($listeners -join ','); Firewall=$firewallText" 'Windows Firewall을 활성화하고 허용 IP·포트를 최소화하세요.'
} elseif (@($listeners).Count -gt 0) {
    Add-Result 'U-18' '서비스관리' '접속 IP 및 포트 제한' 'HIGH' 'MANUAL' "Listen=$($listeners -join ','); Firewall=$firewallText" '방화벽이 켜져 있으나 허용 규칙을 수동 검토하세요.'
} else {
    Add-Result 'U-18' '서비스관리' '접속 IP 및 포트 제한' 'HIGH' 'SAFE' "민감 포트 전체 인터페이스 리스너 없음; Firewall=$firewallText" '현재 양호합니다.'
}

# ── U-20 Anonymous FTP ──────────────────────────────────────────────────────
$ftpService = Get-Service -Name 'ftpsvc'
$ftpStatus = if ($null -eq $ftpService) { 'not-installed' } else { [string]$ftpService.Status }
if ($ftpStatus -eq 'Running') {
    Add-Result 'U-20' '서비스관리' 'Anonymous FTP 비활성화' 'HIGH' 'MANUAL' "ftpsvc=$ftpStatus" 'IIS FTP 익명 인증이 비활성화되어 있는지 수동 확인하세요.'
} else {
    Add-Result 'U-20' '서비스관리' 'Anonymous FTP 비활성화' 'HIGH' 'SAFE' "ftpsvc=$ftpStatus" 'FTP 서비스가 실행 중이 아닙니다.'
}

# ── U-44 Administrator 계정 ─────────────────────────────────────────────────
$adminUser = Get-LocalUser -Name 'Administrator'
if ($null -eq $adminUser) {
    Add-Result 'U-44' '계정관리' 'Administrator 계정 관리' 'CRITICAL' 'MANUAL' 'Administrator 계정 조회 실패' '로컬 사용자 관리 도구로 확인하세요.'
} elseif ($adminUser.Enabled) {
    Add-Result 'U-44' '계정관리' 'Administrator 계정 관리' 'CRITICAL' 'VULNERABLE' "Administrator Enabled=$($adminUser.Enabled), LastLogon=$($adminUser.LastLogon)" '내장 Administrator 계정은 비활성화하거나 이름을 변경하고 최소 권한 계정을 사용하세요.'
} else {
    Add-Result 'U-44' '계정관리' 'Administrator 계정 관리' 'CRITICAL' 'SAFE' "Administrator Enabled=False" '내장 Administrator 계정이 비활성화되어 있습니다.'
}

# ── U-60 원격 접속 서비스 ────────────────────────────────────────────────────
$winrm = Get-Service -Name 'WinRM'
$term = Get-Service -Name 'TermService'
$remoteText = "TermService=$($term.Status), WinRM=$($winrm.Status), RDP fDeny=$rdpDeny"
if (($term.Status -eq 'Running' -and $rdpDeny -eq 0) -or $winrm.Status -eq 'Running') {
    Add-Result 'U-60' '서비스관리' '원격 접속 서비스 최소화' 'LOW' 'MANUAL' $remoteText '원격 관리가 필요하다면 허용 IP와 계정을 제한하세요.'
} else {
    Add-Result 'U-60' '서비스관리' '원격 접속 서비스 최소화' 'LOW' 'SAFE' $remoteText 'RDP/WinRM이 비활성 상태입니다.'
}

# ── U-72 시스템 로깅 ────────────────────────────────────────────────────────
$securityLog = Get-WinEvent -ListLog 'Security'
$auditOutput = auditpol /get /category:* 2>$null
$auditConfigured = @($auditOutput | Where-Object { $_ -match 'Success|Failure|성공|실패' }).Count
$psLogging = (Get-ItemProperty -Path 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\PowerShell\ScriptBlockLogging' -Name 'EnableScriptBlockLogging').EnableScriptBlockLogging
if ($securityLog.IsEnabled -and $auditConfigured -gt 0) {
    Add-Result 'U-72' '로그관리' '정책에 따른 시스템 로깅 설정' 'MEDIUM' 'SAFE' "SecurityLog=$($securityLog.IsEnabled), audit policies=$auditConfigured, ScriptBlockLogging=$psLogging" '로깅이 활성화되어 있습니다. 보존 기간과 중앙 수집을 확인하세요.'
} else {
    Add-Result 'U-72' '로그관리' '정책에 따른 시스템 로깅 설정' 'MEDIUM' 'VULNERABLE' "SecurityLog=$($securityLog.IsEnabled), audit policies=$auditConfigured, ScriptBlockLogging=$psLogging" '감사 정책과 PowerShell 로깅을 활성화하세요.'
}

# ── Output ──────────────────────────────────────────────────────────────────
$payload = [ordered]@{
    meta    = [ordered]@{
        hostname       = $HostnameValue
        ip             = $IpValue
        os             = $OsValue
        scanned_at     = $ScannedAt
        script_version = $ScriptVersion
    }
    results = $results
}

$payload | ConvertTo-Json -Depth 6
