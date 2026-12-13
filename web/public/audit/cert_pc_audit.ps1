# CERT SecurityAI Lab - 업무용 PC 점검 스크립트 (읽기 전용: 설정 조회만 수행)
# 사용법(관리자 PowerShell): .\cert_pc_audit.ps1 > result.json
$ErrorActionPreference = 'Stop'                                   # 조회 실패를 catch로 넘겨 '미판정' 처리
$rows = New-Object System.Collections.ArrayList                    # 결과 목록
function Add-Row($code, $status, $evidence) { [void]$rows.Add(@{ code = $code; status = $status; evidence = "$evidence" }) }   # 결과 1건 추가
function Test-Item2($code, [scriptblock]$probe) {                  # 점검 1건 실행: $probe는 (적합여부, 근거)를 반환
  try { $r = & $probe; if ($null -eq $r[0]) { Add-Row $code 'MANUAL' $r[1] } elseif ($r[0]) { Add-Row $code 'SAFE' $r[1] } else { Add-Row $code 'VULNERABLE' $r[1] } }   # null은 판단 불가
  catch { Add-Row $code 'MANUAL' "자동 확인 실패: $($_.Exception.Message)" }   # 권한·모듈 부족은 수동
}                                                                 # 함수 끝
Test-Item2 'CP-01' {
  $s = Get-MpComputerStatus                                        # Microsoft Defender 상태
  if ($s.RealTimeProtectionEnabled) { return @($true, 'Defender 실시간 감시 사용') }   # 사용 중
  return @($null, 'Defender 비활성: 타사 백신 사용 여부 확인')       # 타사 백신일 수 있어 단정하지 않음
}
Test-Item2 'CP-02' {
  $d = (Get-HotFix | Where-Object InstalledOn | Sort-Object InstalledOn -Descending | Select-Object -First 1).InstalledOn   # 가장 최근 업데이트 설치일
  if ($null -eq $d) { return @($null, '설치일 확인 불가') }          # 값이 없으면 수동
  return @((((Get-Date) - $d).TotalDays -le 45), "최근 설치 $($d.ToString('yyyy-MM-dd'))")   # 45일 기준
}
Test-Item2 'CP-03' {
  $off = @(Get-NetFirewallProfile | Where-Object { -not [bool]($_.Enabled -eq 'True') })   # 꺼진 프로필
  return @(($off.Count -eq 0), "비활성 프로필 $($off.Count)개")
}
Test-Item2 'CP-04' {                                               # 화면보호기(정책 우선, 없으면 사용자 설정)
  $p = Get-ItemProperty 'HKCU:\Software\Policies\Microsoft\Windows\Control Panel\Desktop' -ErrorAction SilentlyContinue   # 조직 정책
  if ($null -eq $p -or $null -eq $p.ScreenSaveTimeOut) { $p = Get-ItemProperty 'HKCU:\Control Panel\Desktop' }   # 사용자 설정
  $ok = ($p.ScreenSaveActive -eq '1') -and ($p.ScreenSaverIsSecure -eq '1') -and ([int]$p.ScreenSaveTimeOut -gt 0) -and ([int]$p.ScreenSaveTimeOut -le 600)   # 10분 이하+암호
  return @($ok, "timeout=$($p.ScreenSaveTimeOut) secure=$($p.ScreenSaverIsSecure)")
}
Test-Item2 'CP-05' { $v = (Get-BitLockerVolume -MountPoint $env:SystemDrive).ProtectionStatus; return @(("$v" -eq 'On'), "BitLocker=$v") }   # 디스크 암호화
Test-Item2 'CP-06' { $v = (Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Winlogon').AutoAdminLogon; return @(("$v" -ne '1'), "AutoAdminLogon=$v") }   # 자동 로그온
Test-Item2 'CP-07' { $n = @(Get-SmbShare | Where-Object { -not $_.Special }).Count; return @(($n -eq 0), "일반 공유 $n개") }   # 공유 폴더
Add-Row 'CP-08' 'MANUAL' '이동식 매체 통제 정책을 담당자가 확인'     # 조직 정책 확인
@{ meta = @{ hostname = $env:COMPUTERNAME; os = [string][System.Environment]::OSVersion.VersionString; script_version = '2026.12' }; results = @($rows) } | ConvertTo-Json -Depth 4   # 표준 JSON 출력
