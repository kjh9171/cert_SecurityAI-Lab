# CERT SecurityAI Lab - 서버(Windows) 점검 스크립트 (읽기 전용: 설정 조회만 수행)
# 사용법(관리자 PowerShell): .\cert_windows_audit.ps1 > result.json
$ErrorActionPreference = 'Stop'                                   # 조회 실패를 catch로 넘겨 '미판정' 처리
$rows = New-Object System.Collections.ArrayList                    # 결과 목록
function Add-Row($code, $status, $evidence) { [void]$rows.Add(@{ code = $code; status = $status; evidence = "$evidence" }) }   # 결과 1건 추가
function Test-Item2($code, [scriptblock]$probe) {                  # 점검 1건 실행: $probe는 (적합여부, 근거)를 반환
  try { $r = & $probe; if ($null -eq $r[0]) { Add-Row $code 'MANUAL' $r[1] } elseif ($r[0]) { Add-Row $code 'SAFE' $r[1] } else { Add-Row $code 'VULNERABLE' $r[1] } }   # null은 판단 불가
  catch { Add-Row $code 'MANUAL' "자동 확인 실패: $($_.Exception.Message)" }   # 권한·모듈 부족은 수동
}                                                                 # 함수 끝
Test-Item2 'CW-01' {                                              # Guest 계정
  $g = Get-LocalUser | Where-Object { $_.SID -like '*-501' }      # 이름 변경에 대비해 SID로 식별
  return @((-not $g.Enabled), "Guest Enabled=$($g.Enabled)")
}
$tmp = Join-Path $env:TEMP ('certsec_' + [guid]::NewGuid().ToString('N') + '.inf')   # 보안 정책 임시 파일
$policy = @{}                                                       # 정책 값 저장소(OS 언어와 무관한 키 사용)
try { secedit /export /areas SECURITYPOLICY /cfg $tmp | Out-Null; Get-Content $tmp | ForEach-Object { if ($_ -match '^(\w+)\s*=\s*(-?\d+)') { $policy[$Matches[1]] = [int]$Matches[2] } } } catch { } finally { Remove-Item $tmp -ErrorAction SilentlyContinue }   # 내보내기 후 즉시 삭제
Test-Item2 'CW-02' { if (-not $policy.ContainsKey('MinimumPasswordLength')) { return @($null, '정책 조회 불가(관리자 권한 필요)') }; return @(($policy['MinimumPasswordLength'] -ge 8), "최소 길이 $($policy['MinimumPasswordLength'])") }   # 암호 길이
Test-Item2 'CW-03' { if (-not $policy.ContainsKey('LockoutBadCount')) { return @($null, '정책 조회 불가') }; $n = $policy['LockoutBadCount']; return @(($n -ge 1 -and $n -le 5), "잠금 임계값 $n") }   # 계정 잠금(0은 잠금 없음)
Test-Item2 'CW-04' { $v = (Get-SmbServerConfiguration).EnableSMB1Protocol; return @((-not $v), "SMB1=$v") }   # SMBv1
Test-Item2 'CW-05' {
  $off = @(Get-NetFirewallProfile | Where-Object { -not [bool]($_.Enabled -eq 'True') })   # 꺼진 프로필
  return @(($off.Count -eq 0), "비활성 프로필 $($off.Count)개")
}
Test-Item2 'CW-06' {                                               # RDP 설정
  $deny = (Get-ItemProperty 'HKLM:\System\CurrentControlSet\Control\Terminal Server').fDenyTSConnections   # RDP 사용 여부
  if ($deny -eq 1) { return @($true, 'RDP 미사용') }               # 꺼져 있으면 노출 없음
  $nla = (Get-ItemProperty 'HKLM:\System\CurrentControlSet\Control\Terminal Server\WinStations\RDP-Tcp').UserAuthentication   # NLA 값
  return @(($nla -eq 1), "NLA=$nla")
}
Test-Item2 'CW-07' {
  $s = Get-MpComputerStatus                                        # Microsoft Defender 상태
  if ($s.RealTimeProtectionEnabled) { return @($true, 'Defender 실시간 감시 사용') }   # 사용 중
  return @($null, 'Defender 비활성: 타사 백신 사용 여부 확인')       # 타사 백신일 수 있어 단정하지 않음
}
Test-Item2 'CW-08' {
  $d = (Get-HotFix | Where-Object InstalledOn | Sort-Object InstalledOn -Descending | Select-Object -First 1).InstalledOn   # 가장 최근 업데이트 설치일
  if ($null -eq $d) { return @($null, '설치일 확인 불가') }          # 값이 없으면 수동
  return @((((Get-Date) - $d).TotalDays -le 45), "최근 설치 $($d.ToString('yyyy-MM-dd'))")   # 45일 기준
}
@{ meta = @{ hostname = $env:COMPUTERNAME; os = [string][System.Environment]::OSVersion.VersionString; script_version = '2026.12' }; results = @($rows) } | ConvertTo-Json -Depth 4   # 표준 JSON 출력
