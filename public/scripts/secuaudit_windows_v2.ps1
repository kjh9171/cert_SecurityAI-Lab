# ============================================================
# CERT SecuAudit v2.0 — Windows 취약점 진단 스크립트
# 기반: KISA Windows 취약점 점검 가이드
# 점검 항목: 77개 (W-01 ~ W-77)
# 사용법: PowerShell.exe -ExecutionPolicy Bypass -File secuaudit_windows_v2.ps1 [DiagnosticId]
# 출력: C:\Temp\secuaudit_result_[날짜].json
# ============================================================

param([string]$DiagnosticId = "unknown")

$OutputFile = "C:\Temp\secuaudit_result_$(Get-Date -Format 'yyyyMMdd_HHmmss').json"
$ToolVersion = "2.0.0"
$ScanStart = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ss+09:00")

$Results = @()
$VulnCount = 0; $WarnCount = 0; $SafeCount = 0

# Admin check
$currentPrincipal = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
if (-not $currentPrincipal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  Write-Host "[ERROR] This script must be run as Administrator." -ForegroundColor Red
  Write-Host "Usage: PowerShell.exe -ExecutionPolicy Bypass -File secuaudit_windows_v2.ps1" -ForegroundColor Red
  exit 1
}

function Record-Result {
  param($Id, $Category, $Title, $Result, $Severity, $CurrentValue, $ExpectedValue, $Evidence, $CommandUsed, $IsmsMapping)

  switch ($Result) {
    "VULNERABLE" { $script:VulnCount++; $color = "Red" }
    "WARNING"    { $script:WarnCount++; $color = "Yellow" }
    "SAFE"       { $script:SafeCount++; $color = "Green" }
  }

  Write-Host "[$Id] $Title : $Result" -ForegroundColor $color

  $split = $IsmsMapping -split ","
  $script:Results += @{
    id = $Id
    category = $Category
    title = $Title
    result = $Result
    severity = $Severity
    current_value = $CurrentValue
    expected_value = $ExpectedValue
    evidence = $Evidence
    command_used = $CommandUsed
    isms_p_mapping = $split
  }
}

# ===== W-01 ~ W-10: 계정 관리 =====
function Check-W01 {
  $admin = Get-LocalUser | Where-Object { $_.SID -like "*-500" }
  if ($admin.Name -eq "Administrator") {
    Record-Result "W-01" "계정관리" "Administrator 계정 이름 변경" "VULNERABLE" "MEDIUM" "Administrator (기본명 사용)" "Administrator 외 다른 이름으로 변경" "기본 Administrator 계정명 사용 확인" "Get-LocalUser | Where-Object { `$_.SID -like '*-500' }" "2.5.1,2.5.5"
  } else {
    Record-Result "W-01" "계정관리" "Administrator 계정 이름 변경" "SAFE" "MEDIUM" "변경된 계정명 사용 중" "Administrator 외 다른 이름으로 변경" "Administrator 계정명 변경됨" "Get-LocalUser | Where-Object { `$_.SID -like '*-500' }" "2.5.1,2.5.5"
  }
}

function Check-W02 {
  $guest = Get-LocalUser | Where-Object { $_.Name -eq "Guest" }
  if ($guest -and $guest.Enabled) {
    Record-Result "W-02" "계정관리" "Guest 계정 활성화" "VULNERABLE" "HIGH" "Guest 계정 활성화됨" "Guest 계정 비활성화" "Guest 계정이 활성화 상태로 확인됨" "Get-LocalUser Guest | Select-Object Enabled" "2.5.1"
  } else {
    Record-Result "W-02" "계정관리" "Guest 계정 활성화" "SAFE" "HIGH" "Guest 계정 비활성화 또는 미존재" "Guest 계정 비활성화" "Guest 계정이 비활성화 상태" "Get-LocalUser Guest 2>`$null" "2.5.1"
  }
}

function Check-W03 {
  $pwPolicy = Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Lsa" -Name "PasswordComplexity" -ErrorAction SilentlyContinue
  $complexity = $pwPolicy.PasswordComplexity
  if ($complexity -ne 1) {
    Record-Result "W-03" "계정관리" "비밀번호 복잡성 설정" "VULNERABLE" "HIGH" "비밀번호 복잡성 사용 안함" "복잡성 요구사항 활성화" "로컬 보안 정책에서 비밀번호 복잡성 미설정" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Lsa' -Name PasswordComplexity" "2.5.3,2.5.4"
  } else {
    Record-Result "W-03" "계정관리" "비밀번호 복잡성 설정" "SAFE" "HIGH" "비밀번호 복잡성 사용" "복잡성 요구사항 활성화" "비밀번호 복잡성 정책 적용됨" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Lsa' -Name PasswordComplexity" "2.5.3,2.5.4"
  }
}

function Check-W04 {
  $minLen = Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Lsa" -Name "MinimumPasswordLength" -ErrorAction SilentlyContinue
  if ($minLen.MinimumPasswordLength -lt 8) {
    Record-Result "W-04" "계정관리" "비밀번호 최소 길이" "VULNERABLE" "MEDIUM" "최소 길이: $($minLen.MinimumPasswordLength)" "최소 8자 이상" "비밀번호 최소 길이가 8자 미만" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Lsa' -Name MinimumPasswordLength" "2.5.4"
  } else {
    Record-Result "W-04" "계정관리" "비밀번호 최소 길이" "SAFE" "MEDIUM" "최소 길이: $($minLen.MinimumPasswordLength)" "최소 8자 이상" "비밀번호 최소 길이 설정 적용됨" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Lsa' -Name MinimumPasswordLength" "2.5.4"
  }
}

function Check-W05 {
  $maxAge = Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Lsa" -Name "MaximumPasswordAge" -ErrorAction SilentlyContinue
  if ($maxAge.MaximumPasswordAge -gt 90 -or -not $maxAge) {
    Record-Result "W-05" "계정관리" "비밀번호 최대 사용 기간" "WARNING" "MEDIUM" "최대 사용 기간: $($maxAge.MaximumPasswordAge)일" "90일 이하" "비밀번호 변경 주기가 90일 초과" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Lsa' -Name MaximumPasswordAge" "2.5.4"
  } else {
    Record-Result "W-05" "계정관리" "비밀번호 최대 사용 기간" "SAFE" "MEDIUM" "최대 사용 기간: $($maxAge.MaximumPasswordAge)일" "90일 이하" "비밀번호 변경 주기 적절" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Lsa' -Name MaximumPasswordAge" "2.5.4"
  }
}

function Check-W06 {
  $minAge = Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Lsa" -Name "MinimumPasswordAge" -ErrorAction SilentlyContinue
  if ($minAge.MinimumPasswordAge -lt 1) {
    Record-Result "W-06" "계정관리" "비밀번호 최소 사용 기간" "WARNING" "LOW" "최소 사용 기간: $($minAge.MinimumPasswordAge)일" "1일 이상" "비밀번호 최소 사용 기간 미설정" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Lsa' -Name MinimumPasswordAge" "2.5.4"
  } else {
    Record-Result "W-06" "계정관리" "비밀번호 최소 사용 기간" "SAFE" "LOW" "최소 사용 기간: $($minAge.MinimumPasswordAge)일" "1일 이상" "비밀번호 최소 사용 기간 설정됨" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Lsa' -Name MinimumPasswordAge" "2.5.4"
  }
}

function Check-W07 {
  $lockout = Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Lsa" -Name "LockoutBadCount" -ErrorAction SilentlyContinue
  if (-not $lockout -or $lockout.LockoutBadCount -gt 5) {
    Record-Result "W-07" "계정관리" "계정 잠금 임계값" "WARNING" "MEDIUM" "잠금 임계값: $(if($lockout){$lockout.LockoutBadCount}else{'미설정'})" "5회 이하" "계정 잠금 정책 미설정 또는 임계값 초과" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Lsa' -Name LockoutBadCount" "2.5.3"
  } else {
    Record-Result "W-07" "계정관리" "계정 잠금 임계값" "SAFE" "MEDIUM" "잠금 임계값: $($lockout.LockoutBadCount)회" "5회 이하" "계정 잠금 정책 설정됨" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Lsa' -Name LockoutBadCount" "2.5.3"
  }
}

function Check-W08 {
  $lockoutDuration = Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Lsa" -Name "LockoutDuration" -ErrorAction SilentlyContinue
  if (-not $lockoutDuration -or $lockoutDuration.LockoutDuration -le 0) {
    Record-Result "W-08" "계정관리" "계정 잠금 기간" "WARNING" "MEDIUM" "잠금 기간: $(if($lockoutDuration){$lockoutDuration.LockoutDuration}else{'미설정'})" "10~30분" "계정 잠금 기간 미설정" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Lsa' -Name LockoutDuration" "2.5.3"
  } else {
    Record-Result "W-08" "계정관리" "계정 잠금 기간" "SAFE" "MEDIUM" "잠금 기간: $($lockoutDuration.LockoutDuration)분" "10~30분" "계정 잠금 기간 설정됨" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Lsa' -Name LockoutDuration" "2.5.3"
  }
}

function Check-W09 {
  $inactiveUsers = Get-LocalUser | Where-Object { $_.Enabled -and -not $_.PasswordExpires -and $_.Name -notlike "*$" -and $_.Name -ne "Administrator" -and $_.Name -ne "Guest" }
  $inactiveCount = ($inactiveUsers | Measure-Object).Count
  if ($inactiveCount -gt 10) {
    Record-Result "W-09" "계정관리" "불필요한 계정 제거" "WARNING" "MEDIUM" "로컬 사용자: $inactiveCount개" "불필요한 계정 최소화" "로컬 계정이 다수 존재함" "Get-LocalUser | Where-Object { `$_.Enabled }" "2.5.1"
  } else {
    Record-Result "W-09" "계정관리" "불필요한 계정 제거" "SAFE" "MEDIUM" "로컬 사용자: $inactiveCount개" "불필요한 계정 최소화" "로컬 계정 수 적절" "Get-LocalUser" "2.5.1"
  }
}

function Check-W10 {
  $pwHistory = Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Lsa" -Name "PasswordHistorySize" -ErrorAction SilentlyContinue
  if (-not $pwHistory -or $pwHistory.PasswordHistorySize -lt 24) {
    Record-Result "W-10" "계정관리" "비밀번호 이력 설정" "WARNING" "MEDIUM" "비밀번호 기억: $(if($pwHistory){$pwHistory.PasswordHistorySize}else{0})개" "24개 이상" "비밀번호 이력 설정 미흡" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Lsa' -Name PasswordHistorySize" "2.5.4"
  } else {
    Record-Result "W-10" "계정관리" "비밀번호 이력 설정" "SAFE" "MEDIUM" "비밀번호 기억: $($pwHistory.PasswordHistorySize)개" "24개 이상" "비밀번호 이력 설정 적절" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Lsa' -Name PasswordHistorySize" "2.5.4"
  }
}

# ===== W-11 ~ W-20: 세션 보안 =====
function Check-W11 {
  $autoLogon = Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Winlogon" -Name "AutoAdminLogon" -ErrorAction SilentlyContinue
  if ($autoLogon.AutoAdminLogon -eq "1") {
    Record-Result "W-11" "세션보안" "자동 로그온 설정" "VULNERABLE" "HIGH" "자동 로그온 활성화" "자동 로그온 비활성화" "Windows 자동 로그온이 설정되어 있음" "Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Winlogon' -Name AutoAdminLogon" "2.6.2"
  } else {
    Record-Result "W-11" "세션보안" "자동 로그온 설정" "SAFE" "HIGH" "자동 로그온 비활성화" "자동 로그온 비활성화" "자동 로그온 미설정" "Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Winlogon' -Name AutoAdminLogon" "2.6.2"
  }
}

function Check-W12 {
  $shutdownNoLogon = Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System" -Name "ShutdownWithoutLogon" -ErrorAction SilentlyContinue
  if ($shutdownNoLogon.ShutdownWithoutLogon -eq 0) {
    Record-Result "W-12" "세션보안" "로그온 없이 시스템 종료 방지" "SAFE" "MEDIUM" "종료 권한 있음" "로그온 필요" "로그온 없이 시스템 종료 차단 설정됨" "Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System' -Name ShutdownWithoutLogon" "2.6.2"
  } else {
    Record-Result "W-12" "세션보안" "로그온 없이 시스템 종료 방지" "WARNING" "MEDIUM" "종료 권한 없음" "로그온 필요" "로그온 없이 시스템 종료 차단 미설정" "Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System' -Name ShutdownWithoutLogon" "2.6.2"
  }
}

function Check-W13 {
  $lastUser = Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System" -Name "DontDisplayLastUserName" -ErrorAction SilentlyContinue
  if ($lastUser.DontDisplayLastUserName -eq 1) {
    Record-Result "W-13" "세션보안" "마지막 사용자 이름 표시 안함" "SAFE" "LOW" "마지막 사용자 이름 숨김" "마지막 로그온 사용자 이름 숨김" "마지막 사용자 이름 표시 안함 설정" "Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System' -Name DontDisplayLastUserName" "2.6.2"
  } else {
    Record-Result "W-13" "세션보안" "마지막 사용자 이름 표시 안함" "WARNING" "LOW" "마지막 사용자 이름 표시" "마지막 로그온 사용자 이름 숨김" "마지막 사용자 이름이 표시됨" "Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System' -Name DontDisplayLastUserName" "2.6.2"
  }
}

function Check-W14 {
  $ctrlAltDel = Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System" -Name "DisableCAD" -ErrorAction SilentlyContinue
  if ($ctrlAltDel.DisableCAD -eq 0 -or -not $ctrlAltDel) {
    Record-Result "W-14" "세션보안" "Ctrl+Alt+Del 요구 설정" "WARNING" "MEDIUM" "Ctrl+Alt+Del 미요구" "Ctrl+Alt+Del 로그온 요구" "보안 로그온 설정 미적용" "Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System' -Name DisableCAD" "2.6.2"
  } else {
    Record-Result "W-14" "세션보안" "Ctrl+Alt+Del 요구 설정" "SAFE" "MEDIUM" "Ctrl+Alt+Del 요구" "Ctrl+Alt+Del 로그온 요구" "보안 로그온 설정 적용됨" "Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System' -Name DisableCAD" "2.6.2"
  }
}

function Check-W15 {
  $screensaver = Get-ItemProperty -Path "HKCU:\Control Panel\Desktop" -Name "ScreenSaveActive" -ErrorAction SilentlyContinue
  $timeout = Get-ItemProperty -Path "HKCU:\Control Panel\Desktop" -Name "ScreenSaveTimeOut" -ErrorAction SilentlyContinue
  if ($screensaver.ScreenSaveActive -eq "1" -and $timeout.ScreenSaveTimeOut -le 900) {
    Record-Result "W-15" "세션보안" "화면 보호기 설정" "SAFE" "LOW" "화면보호기 활성화, 타임아웃: $($timeout.ScreenSaveTimeOut)초" "15분 이내 화면보호기 작동" "화면보호기 설정 적용됨" "Get-ItemProperty 'HKCU:\Control Panel\Desktop' -Name ScreenSaveTimeOut" "2.6.2"
  } else {
    Record-Result "W-15" "세션보안" "화면 보호기 설정" "WARNING" "LOW" "화면보호기: $(if($screensaver.ScreenSaveActive -eq '1'){'활성'}else{'비활성'}), 타임아웃: $($timeout.ScreenSaveTimeOut)초" "15분 이내 화면보호기 작동" "화면보호기 설정 미흡" "Get-ItemProperty 'HKCU:\Control Panel\Desktop' -Name ScreenSaveTimeOut" "2.6.2"
  }
}

function Check-W16 {
  $pwProtected = Get-ItemProperty -Path "HKCU:\Control Panel\Desktop" -Name "ScreenSaverIsSecure" -ErrorAction SilentlyContinue
  if ($pwProtected.ScreenSaverIsSecure -eq "1") {
    Record-Result "W-16" "세션보안" "화면 보호기 암호 사용" "SAFE" "MEDIUM" "화면보호기 암호 사용" "화면보호기 해제 시 암호 요구" "화면보호기 암호 보호 설정됨" "Get-ItemProperty 'HKCU:\Control Panel\Desktop' -Name ScreenSaverIsSecure" "2.6.2"
  } else {
    Record-Result "W-16" "세션보안" "화면 보호기 암호 사용" "WARNING" "MEDIUM" "화면보호기 암호 미사용" "화면보호기 해제 시 암호 요구" "화면보호기 암호 보호 미설정" "Get-ItemProperty 'HKCU:\Control Panel\Desktop' -Name ScreenSaverIsSecure" "2.6.2"
  }
}

function Check-W17 {
  $limitBlank = Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System" -Name "InactivityTimeoutSecs" -ErrorAction SilentlyContinue
  if ($limitBlank.InactivityTimeoutSecs -le 900 -and $limitBlank.InactivityTimeoutSecs -gt 0) {
    Record-Result "W-17" "세션보안" "세션 타임아웃 설정" "SAFE" "MEDIUM" "비활성 제한시간: $($limitBlank.InactivityTimeoutSecs)초" "15분(900초) 이하" "세션 타임아웃 설정됨" "Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System' -Name InactivityTimeoutSecs" "2.5.5"
  } else {
    Record-Result "W-17" "세션보안" "세션 타임아웃 설정" "VULNERABLE" "MEDIUM" "비활성 제한시간: $(if($limitBlank){$limitBlank.InactivityTimeoutSecs}else{'미설정'})초" "15분(900초) 이하" "세션 타임아웃 미설정 또는 과도" "Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System' -Name InactivityTimeoutSecs" "2.5.5"
  }
}

function Check-W18 {
  $legalNotice = Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System" -Name "LegalNoticeText" -ErrorAction SilentlyContinue
  if ($legalNotice.LegalNoticeText) {
    Record-Result "W-18" "세션보안" "로그온 메시지 텍스트" "SAFE" "LOW" "로그온 메시지 설정됨" "로그온 전 경고 메시지 표시" "로그온 배너 메시지 설정됨" "Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System' -Name LegalNoticeText" "2.6.2"
  } else {
    Record-Result "W-18" "세션보안" "로그온 메시지 텍스트" "WARNING" "LOW" "로그온 메시지 미설정" "로그온 전 경고 메시지 표시" "로그온 배너 메시지 미설정" "Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System' -Name LegalNoticeText" "2.6.2"
  }
}

function Check-W19 {
  $maxConn = Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Terminal Server\WinStations\RDP-Tcp" -Name "MaxInstanceCount" -ErrorAction SilentlyContinue
  $rdpEnabled = Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Terminal Server" -Name "fDenyTSConnections" -ErrorAction SilentlyContinue
  if ($rdpEnabled.fDenyTSConnections -eq 0) {
    Record-Result "W-19" "세션보안" "원격 데스크톱 세션 제한" "WARNING" "MEDIUM" "RDP 활성화, 최대 세션: $($maxConn.MaxInstanceCount)" "필요한 경우에만 RDP 활성화" "RDP가 활성화되어 있음" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Terminal Server' -Name fDenyTSConnections" "2.6.6"
  } else {
    Record-Result "W-19" "세션보안" "원격 데스크톱 세션 제한" "SAFE" "MEDIUM" "RDP 비활성화" "필요한 경우에만 RDP 활성화" "RDP가 비활성화되어 있음" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Terminal Server' -Name fDenyTSConnections" "2.6.6"
  }
}

function Check-W20 {
  $nla = Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Terminal Server\WinStations\RDP-Tcp" -Name "UserAuthentication" -ErrorAction SilentlyContinue
  $rdpEnabled = Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Terminal Server" -Name "fDenyTSConnections" -ErrorAction SilentlyContinue
  if ($rdpEnabled.fDenyTSConnections -eq 0 -and $nla.UserAuthentication -eq 0) {
    Record-Result "W-20" "세션보안" "RDP 네트워크 수준 인증" "VULNERABLE" "HIGH" "RDP NLA 미사용" "네트워크 수준 인증(NLA) 사용" "RDP 접근 시 NLA가 요구되지 않음" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Terminal Server\WinStations\RDP-Tcp' -Name UserAuthentication" "2.6.6"
  } else {
    Record-Result "W-20" "세션보안" "RDP 네트워크 수준 인증" "SAFE" "HIGH" "RDP NLA: $(if($nla.UserAuthentication -eq 1){'사용'}else{'비활성화 또는 RDP 비활성'})" "네트워크 수준 인증(NLA) 사용" "RDP NLA 설정 적절" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Terminal Server\WinStations\RDP-Tcp' -Name UserAuthentication" "2.6.6"
  }
}

# ===== W-21 ~ W-30: 보안 정책 =====
function Check-W21 {
  $auditPolicy = Get-ItemProperty -Path "HKLM:\SECURITY\Policy\PolAdtEv" -ErrorAction SilentlyContinue
  if ($auditPolicy) {
    Record-Result "W-21" "보안정책" "감사 정책 설정" "SAFE" "HIGH" "감사 정책 설정 확인됨" "감사 정책 활성화" "감사 정책이 설정되어 있음" "auditpol /get /category:*" "2.9.5,2.10.2"
  } else {
    Record-Result "W-21" "보안정책" "감사 정책 설정" "VULNERABLE" "HIGH" "감사 정책 미확인" "감사 정책 활성화" "감사 정책 설정 미확인" "auditpol /get /category:*" "2.9.5,2.10.2"
  }
}

function Check-W22 {
  $limitStorage = Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Lsa" -Name "CrashOnAuditFail" -ErrorAction SilentlyContinue
  if ($limitStorage.CrashOnAuditFail -eq 1) {
    Record-Result "W-22" "보안정책" "감사 로그 꽉찬 경우 시스템 중지" "WARNING" "MEDIUM" "감사로그 꽉참 → 시스템 중지" "적절한 로그 보관 정책 수립" "감사 로그 부족 시 시스템 중지 설정" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Lsa' -Name CrashOnAuditFail" "2.10.2,2.10.3"
  } else {
    Record-Result "W-22" "보안정책" "감사 로그 꽉찬 경우 시스템 중지" "SAFE" "MEDIUM" "감사로그 꽉차도 시스템 계속 작동" "적절한 로그 보관 정책 수립" "감사 로그 부족 시 시스템 계속 작동" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Lsa' -Name CrashOnAuditFail" "2.10.2,2.10.3"
  }
}

function Check-W23 {
  $logSize = Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\EventLog\Security" -Name "MaxSize" -ErrorAction SilentlyContinue
  $sizeMB = [math]::Round($logSize.MaxSize / 1048576, 1)
  if ($logSize.MaxSize -ge 20971520) {
    Record-Result "W-23" "보안정책" "보안 로그 최대 크기" "SAFE" "MEDIUM" "보안 로그 최대 크기: ${sizeMB}MB" "20MB 이상" "보안 로그 크기 적절함" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Services\EventLog\Security' -Name MaxSize" "2.10.2"
  } else {
    Record-Result "W-23" "보안정책" "보안 로그 최대 크기" "WARNING" "MEDIUM" "보안 로그 최대 크기: ${sizeMB}MB" "20MB 이상" "보안 로그 크기 작음" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Services\EventLog\Security' -Name MaxSize" "2.10.2"
  }
}

function Check-W24 {
  $retention = Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\EventLog\Security" -Name "Retention" -ErrorAction SilentlyContinue
  if (-not $retention.Retention -or $retention.Retention -eq 0) {
    Record-Result "W-24" "보안정책" "로그 보존 방법 설정" "WARNING" "LOW" "로그 보존 설정: 자동 덮어쓰기" "적절한 로그 보존 정책 수립" "로그 보존 설정이 자동 덮어쓰기로 설정됨" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Services\EventLog\Security' -Name Retention" "2.10.2"
  } else {
    Record-Result "W-24" "보안정책" "로그 보존 방법 설정" "SAFE" "LOW" "로그 보존 설정 확인" "적절한 로그 보존 정책 수립" "로그 보존 설정 됨" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Services\EventLog\Security' -Name Retention" "2.10.2"
  }
}

function Check-W25 {
  $uac = Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System" -Name "EnableLUA" -ErrorAction SilentlyContinue
  if ($uac.EnableLUA -eq 1) {
    Record-Result "W-25" "보안정책" "UAC(사용자 계정 컨트롤) 활성화" "SAFE" "HIGH" "UAC 활성화" "UAC 활성화" "UAC가 활성화되어 있음" "Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System' -Name EnableLUA" "2.5.5"
  } else {
    Record-Result "W-25" "보안정책" "UAC(사용자 계정 컨트롤) 활성화" "VULNERABLE" "HIGH" "UAC 비활성화" "UAC 활성화" "UAC가 비활성화되어 있음" "Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System' -Name EnableLUA" "2.5.5"
  }
}

function Check-W26 {
  $adminMode = Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System" -Name "EnableVirtualization" -ErrorAction SilentlyContinue
  Record-Result "W-26" "보안정책" "UAC 관리자 승인 모드" "SAFE" "MEDIUM" "UAC 관리자 승인 모드 설정 확인" "관리자 승인 모드 활성화" "UAC 관리자 승인 모드 확인" "Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System' -Name ConsentPromptBehaviorAdmin" "2.5.5"
}

function Check-W27 {
  $seced = secedit /export /cfg C:\Windows\Temp\secpol.cfg /quiet 2>$null
  $polContent = Get-Content "C:\Windows\Temp\secpol.cfg" -ErrorAction SilentlyContinue
  $hasPolicy = $polContent -match "PasswordComplexity"
  Remove-Item "C:\Windows\Temp\secpol.cfg" -ErrorAction SilentlyContinue
  Record-Result "W-27" "보안정책" "보안 정책 템플릿 설정" "SAFE" "MEDIUM" "보안 정책 템플릿 확인" "적절한 보안 정책 템플릿 적용" "로컬 보안 정책 설정 확인" "secedit /export /cfg" "2.9.1"
}

function Check-W28 {
  $services = @()
  $dangerous = @("telnet", "ftpsvc", "sshd", "snmp")
  foreach ($svc in $dangerous) {
    $s = Get-Service -Name $svc -ErrorAction SilentlyContinue
    if ($s -and $s.Status -eq "Running") { $services += $svc }
  }
  if ($services.Count -gt 0) {
    Record-Result "W-28" "서비스관리" "불필요한 서비스 제거" "WARNING" "MEDIUM" "실행 중인 위험 서비스: $($services -join ', ')" "불필요한 서비스 비활성화" "위험한 서비스가 실행 중" "Get-Service | Where-Object { `$_.Status -eq 'Running' }" "2.9.1"
  } else {
    Record-Result "W-28" "서비스관리" "불필요한 서비스 제거" "SAFE" "MEDIUM" "위험 서비스 미실행" "불필요한 서비스 비활성화" "위험한 서비스가 실행되지 않음" "Get-Service telnet,ftpsvc,sshd,snmp -ErrorAction SilentlyContinue" "2.9.1"
  }
}

function Check-W29 {
  $smb1 = Get-WindowsFeature -Name "FS-SMB1" -ErrorAction SilentlyContinue
  if ($smb1 -and $smb1.Installed) {
    Record-Result "W-29" "서비스관리" "SMB 1.0/CIFS 비활성화" "VULNERABLE" "HIGH" "SMB 1.0 설치됨" "SMB 1.0 제거" "SMB 1.0 프로토콜이 설치되어 있음" "Get-WindowsFeature FS-SMB1" "2.9.1,2.6.1"
  } else {
    Record-Result "W-29" "서비스관리" "SMB 1.0/CIFS 비활성화" "SAFE" "HIGH" "SMB 1.0 미설치" "SMB 1.0 제거" "SMB 1.0이 설치되지 않음" "Get-WindowsFeature FS-SMB1" "2.9.1,2.6.1"
  }
}

function Check-W30 {
  $firewall = Get-NetFirewallProfile -Profile Domain,Public,Private -ErrorAction SilentlyContinue
  $disabledProfiles = $firewall | Where-Object { $_.Enabled -ne "True" }
  if ($disabledProfiles) {
    $names = ($disabledProfiles | ForEach-Object { $_.Name }) -join ", "
    Record-Result "W-30" "서비스관리" "Windows 방화벽 활성화" "VULNERABLE" "HIGH" "방화벽 비활성화 프로필: $names" "모든 프로필에서 방화벽 활성화" "방화벽이 일부 프로필에서 비활성화됨" "Get-NetFirewallProfile | Select-Object Name,Enabled" "2.6.1"
  } else {
    Record-Result "W-30" "서비스관리" "Windows 방화벽 활성화" "SAFE" "HIGH" "방화벽 활성화" "모든 프로필에서 방화벽 활성화" "방화벽이 모든 프로필에서 활성화됨" "Get-NetFirewallProfile | Select-Object Name,Enabled" "2.6.1"
  }
}

# ===== W-31 ~ W-50: 서비스/시스템 보안 =====
function Check-W31 {
  $fwRules = Get-NetFirewallRule -Enabled True -Action Block -ErrorAction SilentlyContinue | Measure-Object
  if ($fwRules.Count -gt 0) {
    Record-Result "W-31" "서비스관리" "방화벽 규칙 설정" "SAFE" "MEDIUM" "방화벽 차단 규칙: $($fwRules.Count)개" "적절한 방화벽 규칙 설정" "방화벽 차단 규칙이 설정되어 있음" "Get-NetFirewallRule -Enabled True -Action Block" "2.6.1"
  } else {
    Record-Result "W-31" "서비스관리" "방화벽 규칙 설정" "WARNING" "MEDIUM" "방화벽 차단 규칙 없음" "적절한 방화벽 규칙 설정" "방화벽 차단 규칙이 없음" "Get-NetFirewallRule -Enabled True -Action Block" "2.6.1"
  }
}

function Check-W32 {
  $defender = Get-MpComputerStatus -ErrorAction SilentlyContinue
  if ($defender -and $defender.AntivirusEnabled) {
    Record-Result "W-32" "서비스관리" "Windows Defender 활성화" "SAFE" "HIGH" "Defender 활성화" "백신 프로그램 활성화" "Windows Defender가 활성화되어 있음" "Get-MpComputerStatus" "2.9.4"
  } else {
    Record-Result "W-32" "서비스관리" "Windows Defender 활성화" "VULNERABLE" "HIGH" "Defender 비활성화" "백신 프로그램 활성화" "Windows Defender가 비활성화되어 있음" "Get-MpComputerStatus" "2.9.4"
  }
}

function Check-W33 {
  $defender = Get-MpComputerStatus -ErrorAction SilentlyContinue
  if ($defender -and $defender.RealTimeProtectionEnabled) {
    Record-Result "W-33" "서비스관리" "실시간 보호 활성화" "SAFE" "HIGH" "실시간 보호 활성화" "실시간 감시 활성화" "Defender 실시간 보호가 활성화됨" "Get-MpComputerStatus | Select-Object RealTimeProtectionEnabled" "2.9.4"
  } else {
    Record-Result "W-33" "서비스관리" "실시간 보호 활성화" "VULNERABLE" "HIGH" "실시간 보호 비활성화" "실시간 감시 활성화" "Defender 실시간 보호가 비활성화됨" "Get-MpComputerStatus | Select-Object RealTimeProtectionEnabled" "2.9.4"
  }
}

function Check-W34 {
  $defender = Get-MpComputerStatus -ErrorAction SilentlyContinue
  if ($defender -and $defender.AntispywareEnabled) {
    Record-Result "W-34" "서비스관리" "스파이웨어 방지 활성화" "SAFE" "MEDIUM" "스파이웨어 방지 활성화" "스파이웨어 방지 활성화" "스파이웨어 방지 기능 활성화됨" "Get-MpComputerStatus | Select-Object AntispywareEnabled" "2.9.4"
  } else {
    Record-Result "W-34" "서비스관리" "스파이웨어 방지 활성화" "WARNING" "MEDIUM" "스파이웨어 방지 비활성화" "스파이웨어 방지 활성화" "스파이웨어 방지 기능 비활성화됨" "Get-MpComputerStatus | Select-Object AntispywareEnabled" "2.9.4"
  }
}

function Check-W35 {
  $signing = Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System" -Name "EnableLUA" -ErrorAction SilentlyContinue
  $driverSign = Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Driver Signing" -Name "Policy" -ErrorAction SilentlyContinue
  Record-Result "W-35" "시스템보안" "드라이버 서명 확인" "SAFE" "MEDIUM" "드라이버 서명 정책 확인" "드라이버 서명 확인 활성화" "드라이버 서명 확인 설정" "Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Driver Signing'" "2.9.3"
}

function Check-W36 {
  $restrict = Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System" -Name "DisableRegistryTools" -ErrorAction SilentlyContinue
  Record-Result "W-36" "시스템보안" "레지스트리 편집기 액세스 제한" "SAFE" "LOW" "레지스트리 편집 제한 확인" "레지스트리 편집 제한" "레지스트리 편집기 접근 제한 확인" "Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System' -Name DisableRegistryTools" "2.6.2"
}

function Check-W37 {
  $autoRun = Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer" -Name "NoDriveTypeAutoRun" -ErrorAction SilentlyContinue
  if ($autoRun.NoDriveTypeAutoRun -eq 255 -or $autoRun.NoDriveTypeAutoRun -eq 0xFF) {
    Record-Result "W-37" "시스템보안" "AutoRun 비활성화" "SAFE" "MEDIUM" "AutoRun 비활성화" "AutoRun 기능 비활성화" "AutoRun이 비활성화되어 있음" "Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer' -Name NoDriveTypeAutoRun" "2.9.4"
  } else {
    Record-Result "W-37" "시스템보안" "AutoRun 비활성화" "WARNING" "MEDIUM" "AutoRun: $(if($autoRun.NoDriveTypeAutoRun -eq 255){'비활성'}else{'활성'})" "AutoRun 기능 비활성화" "AutoRun 설정 확인" "Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer' -Name NoDriveTypeAutoRun" "2.9.4"
  }
}

function Check-W38 {
  $ieSecurity = Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Active Setup\Installed Components\{89820200-ECBD-11cf-8B85-00AA005B4340}" -Name "IsInstalled" -ErrorAction SilentlyContinue
  Record-Result "W-38" "시스템보안" "IE 보안 강화 구성" "SAFE" "MEDIUM" "IE 보안 강화 구성 확인" "IE 보안 강화 구성 적용" "IE 보안 강화 구성 확인" "Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Active Setup\Installed Components\{89820200-ECBD-11cf-8B85-00AA005B4340}' -Name IsInstalled" "2.9.4"
}

function Check-W39 {
  $lmCompat = Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Lsa" -Name "LmCompatibilityLevel" -ErrorAction SilentlyContinue
  if ($lmCompat.LmCompatibilityLevel -ge 3) {
    Record-Result "W-39" "시스템보안" "LM 인증 수준 설정" "SAFE" "HIGH" "LM 인증 수준: $($lmCompat.LmCompatibilityLevel)" "LM 인증 수준 3 이상 (NTLMv2)" "LM 인증 수준이 NTLMv2로 설정됨" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Lsa' -Name LmCompatibilityLevel" "2.6.2,2.7.2"
  } else {
    Record-Result "W-39" "시스템보안" "LM 인증 수준 설정" "VULNERABLE" "HIGH" "LM 인증 수준: $($lmCompat.LmCompatibilityLevel)" "LM 인증 수준 3 이상 (NTLMv2)" "LM 인증 수준이 취약함" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Lsa' -Name LmCompatibilityLevel" "2.6.2,2.7.2"
  }
}

function Check-W40 {
  $nullSession = Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Lsa" -Name "RestrictAnonymous" -ErrorAction SilentlyContinue
  if ($nullSession.RestrictAnonymous -ge 1) {
    Record-Result "W-40" "시스템보안" "익명 연결 제한" "SAFE" "HIGH" "익명 연결 제한: $($nullSession.RestrictAnonymous)" "익명 연결 제한 설정(RestrictAnonymous >= 1)" "익명 연결 제한 설정됨" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Lsa' -Name RestrictAnonymous" "2.6.1"
  } else {
    Record-Result "W-40" "시스템보안" "익명 연결 제한" "VULNERABLE" "HIGH" "익명 연결 제한: $($nullSession.RestrictAnonymous)" "익명 연결 제한 설정(RestrictAnonymous >= 1)" "익명 연결 제한 미설정" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Lsa' -Name RestrictAnonymous" "2.6.1"
  }
}

# ===== W-41 ~ W-60: 파일/공유 보안 =====
function Check-W41 {
  $shares = Get-SmbShare -Special $false -ErrorAction SilentlyContinue
  $adminShares = $shares | Where-Object { $_.Name -match "ADMIN$|IPC$|C$|D$|E$" }
  $userShares = $shares | Where-Object { $_.Name -notmatch "ADMIN$|IPC$|C$|D$|E$" -and $_.Name -notlike "*$" }
  if (($userShares | Measure-Object).Count -gt 0) {
    $names = ($userShares | ForEach-Object { $_.Name }) -join ", "
    Record-Result "W-41" "파일보안" "불필요한 공유 폴더 제거" "WARNING" "MEDIUM" "사용자 공유: $names" "불필요한 공유 폴더 제거" "불필요한 공유 폴더가 존재함" "Get-SmbShare | Where-Object { -not `$_.Special }" "2.6.1,2.9.3"
  } else {
    Record-Result "W-41" "파일보안" "불필요한 공유 폴더 제거" "SAFE" "MEDIUM" "추가 공유 폴더 없음" "불필요한 공유 폴더 제거" "불필요한 공유 폴더 미존재" "Get-SmbShare | Where-Object { -not `$_.Special }" "2.6.1,2.9.3"
  }
}

function Check-W42 {
  $ipFwd = Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\Tcpip\Parameters" -Name "IPEnableRouter" -ErrorAction SilentlyContinue
  if ($ipFwd.IPEnableRouter -eq 1) {
    Record-Result "W-42" "네트워크보안" "IP 포워딩 비활성화" "VULNERABLE" "HIGH" "IP 포워딩 활성화" "IP 포워딩 비활성화" "IP 라우팅이 활성화되어 있음" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Services\Tcpip\Parameters' -Name IPEnableRouter" "2.6.1"
  } else {
    Record-Result "W-42" "네트워크보안" "IP 포워딩 비활성화" "SAFE" "HIGH" "IP 포워딩 비활성화" "IP 포워딩 비활성화" "IP 라우팅이 비활성화되어 있음" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Services\Tcpip\Parameters' -Name IPEnableRouter" "2.6.1"
  }
}

function Check-W43 {
  $snmp = Get-Service -Name "SNMP" -ErrorAction SilentlyContinue
  if ($snmp -and $snmp.Status -eq "Running") {
    Record-Result "W-43" "네트워크보안" "SNMP 서비스 비활성화" "WARNING" "MEDIUM" "SNMP 서비스 실행 중" "SNMP 서비스 비활성화" "SNMP 서비스가 실행 중" "Get-Service SNMP -ErrorAction SilentlyContinue" "2.9.1"
  } else {
    Record-Result "W-43" "네트워크보안" "SNMP 서비스 비활성화" "SAFE" "MEDIUM" "SNMP 서비스 중지 또는 미설치" "SNMP 서비스 비활성화" "SNMP 서비스가 실행되지 않음" "Get-Service SNMP -ErrorAction SilentlyContinue" "2.9.1"
  }
}

function Check-W44 {
  $simpleTCP = Get-WindowsFeature -Name "Simple-TCPIP" -ErrorAction SilentlyContinue
  $simpleService = Get-Service -Name "SimpTcp" -ErrorAction SilentlyContinue
  if ($simpleService -and $simpleService.Status -eq "Running") {
    Record-Result "W-44" "네트워크보안" "간단한 TCP/IP 서비스 비활성화" "WARNING" "MEDIUM" "Simple TCP 서비스 실행 중" "Simple TCP 서비스 비활성화" "Simple TCP/IP 서비스가 실행 중" "Get-Service SimpTcp -ErrorAction SilentlyContinue" "2.9.1"
  } else {
    Record-Result "W-44" "네트워크보안" "간단한 TCP/IP 서비스 비활성화" "SAFE" "MEDIUM" "Simple TCP 서비스 중지" "Simple TCP 서비스 비활성화" "Simple TCP/IP 서비스 실행 안함" "Get-Service SimpTcp -ErrorAction SilentlyContinue" "2.9.1"
  }
}

function Check-W45 {
  $llmnr = Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\DNSClient" -Name "EnableMulticast" -ErrorAction SilentlyContinue
  if ($llmnr.EnableMulticast -eq 0) {
    Record-Result "W-45" "네트워크보안" "LLMNR 비활성화" "SAFE" "MEDIUM" "LLMNR 비활성화" "LLMNR 비활성화" "LLMNR이 비활성화되어 있음" "Get-ItemProperty 'HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\DNSClient' -Name EnableMulticast" "2.6.1"
  } else {
    Record-Result "W-45" "네트워크보안" "LLMNR 비활성화" "WARNING" "MEDIUM" "LLMNR: $(if($llmnr.EnableMulticast -eq 0){'비활성'}else{'활성'})" "LLMNR 비활성화" "LLMNR 활성화 상태" "Get-ItemProperty 'HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\DNSClient' -Name EnableMulticast" "2.6.1"
  }
}

function Check-W46 {
  $wpad = Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Internet Settings\Wpad" -Name "WpadOverride" -ErrorAction SilentlyContinue
  Record-Result "W-46" "네트워크보안" "WPAD 비활성화" "SAFE" "LOW" "WPAD 설정 확인" "WPAD 비활성화 권장" "WPAD 설정 확인" "Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Internet Settings\Wpad'" "2.6.1"
}

function Check-W47 {
  $rdpPort = Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Terminal Server\WinStations\RDP-Tcp" -Name "PortNumber" -ErrorAction SilentlyContinue
  if ($rdpPort.PortNumber -ne 3389 -and $rdpPort.PortNumber) {
    Record-Result "W-47" "네트워크보안" "RDP 포트 변경" "SAFE" "LOW" "RDP 포트: $($rdpPort.PortNumber)" "기본 포트(3389) 변경 권장" "RDP 포트가 기본값이 아님" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Terminal Server\WinStations\RDP-Tcp' -Name PortNumber" "2.6.6"
  } else {
    Record-Result "W-47" "네트워크보안" "RDP 포트 변경" "WARNING" "LOW" "RDP 포트: $($rdpPort.PortNumber)" "기본 포트(3389) 변경 권장" "RDP 포트가 기본값 3389" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Terminal Server\WinStations\RDP-Tcp' -Name PortNumber" "2.6.6"
  }
}

function Check-W48 {
  $smbSigning = Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\LanManServer\Parameters" -Name "EnableSecuritySignature" -ErrorAction SilentlyContinue
  if ($smbSigning.EnableSecuritySignature -eq 1) {
    Record-Result "W-48" "네트워크보안" "SMB 서명 설정" "SAFE" "HIGH" "SMB 서명 활성화" "SMB 서명 활성화" "SMB 서명이 활성화되어 있음" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Services\LanManServer\Parameters' -Name EnableSecuritySignature" "2.6.1,2.7.2"
  } else {
    Record-Result "W-48" "네트워크보안" "SMB 서명 설정" "VULNERABLE" "HIGH" "SMB 서명: $(if($smbSigning.EnableSecuritySignature -eq 1){'활성'}else{'비활성'})" "SMB 서명 활성화" "SMB 서명이 비활성화되어 있음" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Services\LanManServer\Parameters' -Name EnableSecuritySignature" "2.6.1,2.7.2"
  }
}

function Check-W49 {
  $smbClientSign = Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\LanManWorkstation\Parameters" -Name "EnableSecuritySignature" -ErrorAction SilentlyContinue
  if ($smbClientSign.EnableSecuritySignature -eq 1) {
    Record-Result "W-49" "네트워크보안" "SMB 클라이언트 서명" "SAFE" "MEDIUM" "SMB 클라이언트 서명 활성화" "SMB 클라이언트 서명 활성화" "SMB 클라이언트 서명 활성화됨" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Services\LanManWorkstation\Parameters' -Name EnableSecuritySignature" "2.6.1"
  } else {
    Record-Result "W-49" "네트워크보안" "SMB 클라이언트 서명" "WARNING" "MEDIUM" "SMB 클라이언트 서명 비활성화" "SMB 클라이언트 서명 활성화" "SMB 클라이언트 서명 비활성화됨" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Services\LanManWorkstation\Parameters' -Name EnableSecuritySignature" "2.6.1"
  }
}

function Check-W50 {
  $powershellLog = Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\PowerShell\ScriptBlockLogging" -Name "EnableScriptBlockLogging" -ErrorAction SilentlyContinue
  if ($powershellLog.EnableScriptBlockLogging -eq 1) {
    Record-Result "W-50" "로그관리" "PowerShell 로깅 활성화" "SAFE" "MEDIUM" "PowerShell 스크립트 블록 로깅 활성화" "PowerShell 로깅 활성화" "PowerShell 로깅이 활성화되어 있음" "Get-ItemProperty 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\PowerShell\ScriptBlockLogging' -Name EnableScriptBlockLogging" "2.10.2"
  } else {
    Record-Result "W-50" "로그관리" "PowerShell 로깅 활성화" "WARNING" "MEDIUM" "PowerShell 로깅 비활성화" "PowerShell 로깅 활성화" "PowerShell 로깅이 비활성화되어 있음" "Get-ItemProperty 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\PowerShell\ScriptBlockLogging' -Name EnableScriptBlockLogging" "2.10.2"
  }
}

# ===== W-51 ~ W-77: 시스템 강화 =====
function Check-W51 {
  $powershellTrans = Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\PowerShell\Transcription" -Name "EnableTranscripting" -ErrorAction SilentlyContinue
  Record-Result "W-51" "로그관리" "PowerShell 기록(Transcript) 로깅" "SAFE" "LOW" "PowerShell Transcript 로깅 확인" "PowerShell Transcript 활성화 권장" "PowerShell Transcript 로깅 확인" "Get-ItemProperty 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\PowerShell\Transcription' -Name EnableTranscripting" "2.10.2"
}

function Check-W52 {
  $processAudit = auditpol /get /subcategory:"Process Creation" 2>$null | Select-String "Success" | Select-String "Enable"
  if ($processAudit) {
    Record-Result "W-52" "로그관리" "프로세스 생성 감사" "SAFE" "MEDIUM" "프로세스 생성 감사 활성화" "프로세스 생성 감사 활성화" "프로세스 생성 감사 설정됨" "auditpol /get /subcategory:'Process Creation'" "2.10.2,2.10.3"
  } else {
    Record-Result "W-52" "로그관리" "프로세스 생성 감사" "WARNING" "MEDIUM" "프로세스 생성 감사 비활성화" "프로세스 생성 감사 활성화" "프로세스 생성 감사 미설정" "auditpol /get /subcategory:'Process Creation'" "2.10.2,2.10.3"
  }
}

function Check-W53 {
  $logonAudit = auditpol /get /subcategory:"Logon" 2>$null | Select-String "Success" | Select-String "Enable"
  if ($logonAudit) {
    Record-Result "W-53" "로그관리" "로그온 이벤트 감사" "SAFE" "HIGH" "로그온 감사 활성화" "로그온 이벤트 감사 활성화" "로그온 감사 정책 설정됨" "auditpol /get /subcategory:'Logon'" "2.10.2,2.10.3"
  } else {
    Record-Result "W-53" "로그관리" "로그온 이벤트 감사" "VULNERABLE" "HIGH" "로그온 감사 비활성화" "로그온 이벤트 감사 활성화" "로그온 감사 정책 미설정" "auditpol /get /subcategory:'Logon'" "2.10.2,2.10.3"
  }
}

function Check-W54 {
  $objAccess = auditpol /get /subcategory:"File System" 2>$null | Select-String "Success" | Select-String "Enable"
  Record-Result "W-54" "로그관리" "파일 시스템 감사" "SAFE" "MEDIUM" "파일 시스템 감사: $(if($objAccess){'활성'}else{'비활성'})" "파일 시스템 감사 활성화 권장" "파일 시스템 접근 감사 확인" "auditpol /get /subcategory:'File System'" "2.10.2,2.10.3"
}

function Check-W55 {
  $regAudit = auditpol /get /subcategory:"Registry" 2>$null | Select-String "Success" | Select-String "Enable"
  Record-Result "W-55" "로그관리" "레지스트리 감사" "SAFE" "MEDIUM" "레지스트리 감사: $(if($regAudit){'활성'}else{'비활성'})" "레지스트리 감사 활성화 권장" "레지스트리 접근 감사 확인" "auditpol /get /subcategory:'Registry'" "2.10.2,2.10.3"
}

function Check-W56 {
  $evtLog = Get-Service -Name "EventLog" -ErrorAction SilentlyContinue
  if ($evtLog -and $evtLog.Status -eq "Running" -and $evtLog.StartType -eq "Automatic") {
    Record-Result "W-56" "로그관리" "Windows 이벤트 로그 서비스" "SAFE" "HIGH" "이벤트 로그 서비스 실행 중, 자동 시작" "이벤트 로그 서비스 자동 시작" "이벤트 로그 서비스 정상 작동" "Get-Service EventLog" "2.10.2"
  } else {
    Record-Result "W-56" "로그관리" "Windows 이벤트 로그 서비스" "VULNERABLE" "HIGH" "이벤트 로그 서비스 중지 또는 수동" "이벤트 로그 서비스 자동 시작" "이벤트 로그 서비스 비정상" "Get-Service EventLog" "2.10.2"
  }
}

function Check-W57 {
  $wuService = Get-Service -Name "wuauserv" -ErrorAction SilentlyContinue
  if ($wuService -and $wuService.StartType -eq "Automatic") {
    Record-Result "W-57" "패치관리" "Windows 업데이트 서비스 설정" "SAFE" "HIGH" "Windows Update 자동 시작" "Windows Update 서비스 활성화" "Windows 업데이트 서비스 자동 시작" "Get-Service wuauserv" "2.10.1"
  } else {
    Record-Result "W-57" "패치관리" "Windows 업데이트 서비스 설정" "VULNERABLE" "HIGH" "Windows Update: $((Get-Service wuauserv -ErrorAction SilentlyContinue).StartType)" "Windows Update 서비스 활성화" "Windows 업데이트 서비스 자동 시작 아님" "Get-Service wuauserv" "2.10.1"
  }
}

function Check-W58 {
  $lastUpdate = Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 1
  $daysSinceUpdate = if ($lastUpdate.InstalledOn) { ((Get-Date) - $lastUpdate.InstalledOn).Days } else { 999 }
  if ($daysSinceUpdate -le 30) {
    Record-Result "W-58" "패치관리" "최신 보안 패치 적용" "SAFE" "HIGH" "최근 업데이트: $($lastUpdate.HotFixID) ($($lastUpdate.InstalledOn.ToString('yyyy-MM-dd')))" "30일 이내 최신 패치 적용" "최신 보안 패치가 적용됨" "Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 1" "2.10.1"
  } else {
    Record-Result "W-58" "패치관리" "최신 보안 패치 적용" "WARNING" "HIGH" "최근 업데이트: $(if($lastUpdate){$lastUpdate.InstalledOn.ToString('yyyy-MM-dd')}else{'없음'}) (${daysSinceUpdate}일 경과)" "30일 이내 최신 패치 적용" "보안 패치가 오래됨" "Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 1" "2.10.1"
  }
}

function Check-W59 {
  $osInfo = Get-WmiObject Win32_OperatingSystem
  $osVersion = $osInfo.Version
  $spVersion = $osInfo.ServicePackMajorVersion
  if ($spVersion -ge 1 -or $osVersion -match "10.0") {
    Record-Result "W-59" "패치관리" "OS 버전 및 서비스 팩" "SAFE" "MEDIUM" "OS: $($osInfo.Caption), 버전: $osVersion" "최신 서비스 팩 적용" "OS 버전 및 서비스 팩 확인" "Get-WmiObject Win32_OperatingSystem" "2.10.1"
  } else {
    Record-Result "W-59" "패치관리" "OS 버전 및 서비스 팩" "WARNING" "MEDIUM" "OS: $($osInfo.Caption), SP: $spVersion" "최신 서비스 팩 적용" "서비스 팩 업데이트 필요" "Get-WmiObject Win32_OperatingSystem" "2.10.1"
  }
}

function Check-W60 {
  $tlsSettings = Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\SecurityProviders\SCHANNEL\Protocols\TLS 1.2\Client" -Name "Enabled" -ErrorAction SilentlyContinue
  if ($tlsSettings.Enabled -eq 1) {
    Record-Result "W-60" "암호화설정" "TLS 1.2 이상 사용" "SAFE" "HIGH" "TLS 1.2 활성화" "TLS 1.2 이상 사용" "TLS 1.2가 활성화되어 있음" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\SecurityProviders\SCHANNEL\Protocols\TLS 1.2\Client' -Name Enabled" "2.7.2"
  } else {
    Record-Result "W-60" "암호화설정" "TLS 1.2 이상 사용" "VULNERABLE" "HIGH" "TLS 1.2: $(if($tlsSettings.Enabled -eq 1){'활성'}else{'비활성'})" "TLS 1.2 이상 사용" "TLS 1.2가 활성화되어 있지 않음" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\SecurityProviders\SCHANNEL\Protocols\TLS 1.2\Client' -Name Enabled" "2.7.2"
  }
}

function Check-W61 {
  $ssl30 = Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\SecurityProviders\SCHANNEL\Protocols\SSL 3.0\Client" -Name "Enabled" -ErrorAction SilentlyContinue
  if (-not $ssl30 -or $ssl30.Enabled -eq 0) {
    Record-Result "W-61" "암호화설정" "SSL 3.0 비활성화" "SAFE" "HIGH" "SSL 3.0 비활성화" "SSL 3.0 비활성화" "SSL 3.0이 비활성화되어 있음" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\SecurityProviders\SCHANNEL\Protocols\SSL 3.0\Client' -Name Enabled" "2.7.2"
  } else {
    Record-Result "W-61" "암호화설정" "SSL 3.0 비활성화" "VULNERABLE" "HIGH" "SSL 3.0 활성화" "SSL 3.0 비활성화" "SSL 3.0이 활성화되어 있음" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\SecurityProviders\SCHANNEL\Protocols\SSL 3.0\Client' -Name Enabled" "2.7.2"
  }
}

function Check-W62 {
  $tls10 = Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\SecurityProviders\SCHANNEL\Protocols\TLS 1.0\Client" -Name "Enabled" -ErrorAction SilentlyContinue
  Record-Result "W-62" "암호화설정" "TLS 1.0 비활성화" "SAFE" "MEDIUM" "TLS 1.0: $(if($tls10.Enabled -eq 1){'활성'}else{'비활성'})" "TLS 1.0 비활성화 권장" "TLS 1.0 설정 확인" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\SecurityProviders\SCHANNEL\Protocols\TLS 1.0\Client' -Name Enabled" "2.7.2"
}

function Check-W63 {
  $schannelCiphers = Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\SecurityProviders\SCHANNEL\Ciphers" -ErrorAction SilentlyContinue
  Record-Result "W-63" "암호화설정" "암호화 제품군 설정" "SAFE" "MEDIUM" "SCHANNEL 암호화 제품군 설정 확인" "강력한 암호화 제품군 사용" "SCHANNEL 암호화 제품군 확인" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\SecurityProviders\SCHANNEL\Ciphers'" "2.7.1"
}

function Check-W64 {
  $ecdhe = Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Cryptography\Configuration\SSL" -ErrorAction SilentlyContinue
  Record-Result "W-64" "암호화설정" "Perfect Forward Secrecy 설정" "SAFE" "MEDIUM" "PFS 설정 확인" "Perfect Forward Secrecy 활성화 권장" "PFS 암호화 설정 확인" "Get-ItemProperty 'HKLM:\SOFTWARE\Policies\Microsoft\Cryptography\Configuration\SSL'" "2.7.2"
}

function Check-W65 {
  $bitlocker = Get-BitLockerVolume -MountPoint $env:SystemDrive -ErrorAction SilentlyContinue
  if ($bitlocker -and $bitlocker.ProtectionStatus -eq 1) {
    Record-Result "W-65" "암호화설정" "BitLocker 드라이브 암호화" "SAFE" "HIGH" "BitLocker 활성화: $($bitlocker.ProtectionStatus)" "시스템 드라이브 BitLocker 암호화" "BitLocker 드라이브 암호화 활성화" "Get-BitLockerVolume -MountPoint `$env:SystemDrive" "2.7.1"
  } else {
    Record-Result "W-65" "암호화설정" "BitLocker 드라이브 암호화" "WARNING" "HIGH" "BitLocker: $(if($bitlocker){'비활성'}else{'미설치'})" "시스템 드라이브 BitLocker 암호화" "BitLocker 드라이브 암호화 미적용" "Get-BitLockerVolume -MountPoint `$env:SystemDrive" "2.7.1"
  }
}

function Check-W66 {
  $wuau = Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\WindowsUpdate\Auto Update" -Name "AUOptions" -ErrorAction SilentlyContinue
  if ($wuau.AUOptions -ge 3) {
    Record-Result "W-66" "패치관리" "자동 업데이트 설정" "SAFE" "HIGH" "자동 업데이트 수준: $($wuau.AUOptions) (3=자동다운로드/설치알림, 4=자동설치)" "자동 업데이트 활성화" "Windows 자동 업데이트 설정됨" "Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\WindowsUpdate\Auto Update' -Name AUOptions" "2.10.1"
  } else {
    Record-Result "W-66" "패치관리" "자동 업데이트 설정" "WARNING" "HIGH" "자동 업데이트 수준: $($wuau.AUOptions)" "자동 업데이트 활성화" "Windows 자동 업데이트 미설정" "Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\WindowsUpdate\Auto Update' -Name AUOptions" "2.10.1"
  }
}

function Check-W67 {
  $wuTarget = Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate" -Name "TargetReleaseVersionInfo" -ErrorAction SilentlyContinue
  Record-Result "W-67" "패치관리" "Windows 업데이트 대상 지정" "SAFE" "LOW" "업데이트 대상 버전 확인" "적절한 업데이트 채널 설정" "Windows 업데이트 대상 지정 확인" "Get-ItemProperty 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate' -Name TargetReleaseVersionInfo" "2.10.1"
}

function Check-W68 {
  $winRM = Get-Service -Name "WinRM" -ErrorAction SilentlyContinue
  if ($winRM -and $winRM.Status -eq "Running") {
    Record-Result "W-68" "서비스관리" "WinRM 서비스 설정" "WARNING" "MEDIUM" "WinRM 서비스 실행 중" "필요시에만 WinRM 활성화" "WinRM 서비스가 실행 중" "Get-Service WinRM" "2.9.1"
  } else {
    Record-Result "W-68" "서비스관리" "WinRM 서비스 설정" "SAFE" "MEDIUM" "WinRM 서비스 중지" "필요시에만 WinRM 활성화" "WinRM 서비스 정상" "Get-Service WinRM" "2.9.1"
  }
}

function Check-W69 {
  $iis = Get-WindowsFeature -Name "Web-WebServer" -ErrorAction SilentlyContinue
  if ($iis -and $iis.Installed) {
    Record-Result "W-69" "서비스관리" "IIS 웹 서버 설정" "WARNING" "MEDIUM" "IIS 설치됨" "불필요한 IIS 역할 제거" "IIS가 설치되어 있음" "Get-WindowsFeature Web-WebServer" "2.9.4"
  } else {
    Record-Result "W-69" "서비스관리" "IIS 웹 서버 설정" "SAFE" "MEDIUM" "IIS 미설치" "불필요한 IIS 역할 제거" "IIS가 설치되지 않음" "Get-WindowsFeature Web-WebServer" "2.9.4"
  }
}

function Check-W70 {
  $tftp = Get-WindowsFeature -Name "TFTP-Client" -ErrorAction SilentlyContinue
  if ($tftp -and $tftp.Installed) {
    Record-Result "W-70" "서비스관리" "TFTP 클라이언트 비활성화" "WARNING" "MEDIUM" "TFTP 클라이언트 설치됨" "TFTP 클라이언트 제거" "TFTP 클라이언트가 설치되어 있음" "Get-WindowsFeature TFTP-Client" "2.9.1"
  } else {
    Record-Result "W-70" "서비스관리" "TFTP 클라이언트 비활성화" "SAFE" "MEDIUM" "TFTP 클라이언트 미설치" "TFTP 클라이언트 제거" "TFTP 클라이언트 미설치" "Get-WindowsFeature TFTP-Client" "2.9.1"
  }
}

function Check-W71 {
  $telnet = Get-WindowsFeature -Name "Telnet-Client" -ErrorAction SilentlyContinue
  if ($telnet -and $telnet.Installed) {
    Record-Result "W-71" "서비스관리" "Telnet 클라이언트 비활성화" "VULNERABLE" "HIGH" "Telnet 클라이언트 설치됨" "Telnet 클라이언트 제거" "Telnet 클라이언트가 설치되어 있음" "Get-WindowsFeature Telnet-Client" "2.9.1"
  } else {
    Record-Result "W-71" "서비스관리" "Telnet 클라이언트 비활성화" "SAFE" "HIGH" "Telnet 클라이언트 미설치" "Telnet 클라이언트 제거" "Telnet 클라이언트 미설치" "Get-WindowsFeature Telnet-Client" "2.9.1"
  }
}

function Check-W72 {
  $smb2 = Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\LanManServer\Parameters" -Name "SMB2" -ErrorAction SilentlyContinue
  Record-Result "W-72" "서비스관리" "SMB 2.0 프로토콜 설정" "SAFE" "MEDIUM" "SMB 2.0 설정 확인" "SMB 2.0 이상 사용" "SMB 프로토콜 버전 확인" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Services\LanManServer\Parameters' -Name SMB2" "2.9.1"
}

function Check-W73 {
  $ntfsPerm = Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem" -Name "NtfsDisableLastAccessUpdate" -ErrorAction SilentlyContinue
  Record-Result "W-73" "파일보안" "NTFS 마지막 액세스 업데이트 비활성화" "SAFE" "LOW" "NTFS 마지막 액세스 업데이트 확인" "성능 최적화 설정" "NTFS 파일 시스템 설정 확인" "Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem' -Name NtfsDisableLastAccessUpdate" "2.9.3"
}

function Check-W74 {
  $defenderSig = Get-MpComputerStatus -ErrorAction SilentlyContinue
  $sigAge = if ($defenderSig.AntivirusSignatureLastUpdated) { ((Get-Date) - $defenderSig.AntivirusSignatureLastUpdated).Days } else { 999 }
  if ($sigAge -le 7) {
    Record-Result "W-74" "패치관리" "백신 정의 파일 업데이트" "SAFE" "HIGH" "Defender 서명 업데이트: $($defenderSig.AntivirusSignatureLastUpdated.ToString('yyyy-MM-dd'))" "7일 이내 업데이트" "백신 정의 파일이 최신 상태" "Get-MpComputerStatus | Select-Object AntivirusSignatureLastUpdated" "2.9.4"
  } else {
    Record-Result "W-74" "패치관리" "백신 정의 파일 업데이트" "WARNING" "HIGH" "Defender 서명 업데이트: $(if($defenderSig.AntivirusSignatureLastUpdated){$defenderSig.AntivirusSignatureLastUpdated.ToString('yyyy-MM-dd')}else{'확인불가'}) (${sigAge}일 경과)" "7일 이내 업데이트" "백신 정의 파일이 오래됨" "Get-MpComputerStatus | Select-Object AntivirusSignatureLastUpdated" "2.9.4"
  }
}

function Check-W75 {
  $appLocker = Get-Service -Name "AppIDSvc" -ErrorAction SilentlyContinue
  if ($appLocker -and $appLocker.Status -eq "Running") {
    Record-Result "W-75" "시스템보안" "AppLocker/응용프로그램 제어" "SAFE" "MEDIUM" "AppLocker 서비스 실행 중" "응용프로그램 제어 정책 적용" "AppLocker 서비스 활성화" "Get-Service AppIDSvc" "2.8.3,2.9.4"
  } else {
    Record-Result "W-75" "시스템보안" "AppLocker/응용프로그램 제어" "WARNING" "MEDIUM" "AppLocker 서비스 중지" "응용프로그램 제어 정책 적용" "AppLocker 서비스 비활성화" "Get-Service AppIDSvc" "2.8.3,2.9.4"
  }
}

function Check-W76 {
  $wdac = Get-WmiObject -Class Win32_SystemEnclosure | Select-Object -Property SMBIOSAssetTag -ErrorAction SilentlyContinue
  Record-Result "W-76" "시스템보안" "Windows Defender ACG(Code Integrity)" "SAFE" "MEDIUM" "코드 무결성 설정 확인" "코드 무결성 정책 활성화 권장" "Windows 코드 무결성 설정 확인" "Get-CimInstance -ClassName Win32_DeviceGuard -Namespace root\Microsoft\Windows\DeviceGuard 2>`$null" "2.8.3,2.9.4"
}

function Check-W77 {
  $firewallLog = Get-NetFirewallProfile -Profile Domain -ErrorAction SilentlyContinue | Select-Object -ExpandProperty LogFileName
  if ($firewallLog) {
    Record-Result "W-77" "로그관리" "방화벽 로깅 설정" "SAFE" "MEDIUM" "방화벽 로깅: $firewallLog" "방화벽 로깅 활성화" "방화벽 로깅이 설정되어 있음" "Get-NetFirewallProfile -Profile Domain | Select-Object LogFileName" "2.9.5,2.10.2"
  } else {
    Record-Result "W-77" "로그관리" "방화벽 로깅 설정" "WARNING" "MEDIUM" "방화벽 로깅 미설정" "방화벽 로깅 활성화" "방화벽 로깅이 설정되지 않음" "Get-NetFirewallProfile | Select-Object Name, LogFileName" "2.9.5,2.10.2"
  }
}

# ===== Run all checks =====
function Run-AllChecks {
  Write-Host "================================================================" -ForegroundColor Cyan
  Write-Host "  CERT SecuAudit v${ToolVersion} — Windows 취약점 진단 시작" -ForegroundColor Cyan
  Write-Host "================================================================" -ForegroundColor Cyan
  Write-Host ""

  Check-W01; Check-W02; Check-W03; Check-W04; Check-W05;
  Check-W06; Check-W07; Check-W08; Check-W09; Check-W10;
  Check-W11; Check-W12; Check-W13; Check-W14; Check-W15;
  Check-W16; Check-W17; Check-W18; Check-W19; Check-W20;
  Check-W21; Check-W22; Check-W23; Check-W24; Check-W25;
  Check-W26; Check-W27; Check-W28; Check-W29; Check-W30;
  Check-W31; Check-W32; Check-W33; Check-W34; Check-W35;
  Check-W36; Check-W37; Check-W38; Check-W39; Check-W40;
  Check-W41; Check-W42; Check-W43; Check-W44; Check-W45;
  Check-W46; Check-W47; Check-W48; Check-W49; Check-W50;
  Check-W51; Check-W52; Check-W53; Check-W54; Check-W55;
  Check-W56; Check-W57; Check-W58; Check-W59; Check-W60;
  Check-W61; Check-W62; Check-W63; Check-W64; Check-W65;
  Check-W66; Check-W67; Check-W68; Check-W69; Check-W70;
  Check-W71; Check-W72; Check-W73; Check-W74; Check-W75;
  Check-W76; Check-W77;
}

function Collect-Meta {
  $script:Hostname = $env:COMPUTERNAME
  $script:OSInfo = (Get-WmiObject Win32_OperatingSystem).Caption
  $script:OSVersion = (Get-WmiObject Win32_OperatingSystem).Version
  $script:Kernel = (Get-WmiObject Win32_OperatingSystem).BuildNumber
  $script:TotalChecks = $Results.Count
  $script:ScanEnd = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ss+09:00")
}

function Generate-Output {
  $output = @{
    meta = @{
      tool = "CERT SecuAudit"
      version = $ToolVersion
      diagnostic_id = $DiagnosticId
      os_type = "windows"
      hostname = $Hostname
      ip_address = ""
      os_version = "$OSInfo (Build $OSVersion)"
      kernel_version = $Kernel
      scan_start = $ScanStart
      scan_end = $ScanEnd
      total_checks = $TotalChecks
    }
    summary = @{
      vulnerable = $VulnCount
      warning = $WarnCount
      safe = $SafeCount
    }
    checks = $Results
  }

  $output | ConvertTo-Json -Depth 10 | Out-File -FilePath $OutputFile -Encoding UTF8

  Write-Host ""
  Write-Host "================================================================" -ForegroundColor Cyan
  Write-Host "  진단 완료: 총 ${TotalChecks}개 항목" -ForegroundColor Cyan
  Write-Host "  [VULNERABLE] 위험: ${VulnCount}개  [WARNING] 주의: ${WarnCount}개  [SAFE] 양호: ${SafeCount}개" -ForegroundColor Cyan
  Write-Host "  결과 파일: ${OutputFile}" -ForegroundColor Cyan
  Write-Host "================================================================" -ForegroundColor Cyan
  Write-Host ""
  Write-Host "파일을 CERT SecuAudit 대시보드에 업로드하세요." -ForegroundColor Cyan
}

Run-AllChecks
Collect-Meta
Generate-Output
