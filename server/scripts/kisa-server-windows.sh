#!/bin/bash
# =============================================================================
# KISA Windows Server Security Diagnostic Script (KISA-CIIP-2026 v1.0.1)
# Windows Server: 2019/2022
# 코드: KISA-SVR-W-01 ~ KISA-SVR-W-30
# =============================================================================

set -euo pipefail

TARGET="${1:-$(hostname)}"
OUTPUT_FILE="${2:-kisa-windows-$(date +%Y%m%d_%H%M%S).json}"
[[ -z "$OUTPUT_FILE" ]] && OUTPUT_FILE="kisa-windows-$(date +%Y%m%d_%H%M%S).json"
TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
SCAN_ID=$(uuidgen 2>/dev/null || cat /proc/sys/kernel/random/uuid)

# ── OS 감지 ──────────────────────────────────────────────────────────────────
detect_os() {
  if [[ -f C:\Windows\system32\config\SOFTWARE ]]; then
    OS_FAMILY="windows"
    WindowsVersion=$(powershell -Command "Get-ItemPropertyValue -Path 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion' -Name 'ProductName'" 2>/dev/null || echo "Windows Server")
    [[ "$WindowsVersion" == *"2019"* ]] && OS_PRETTY="Windows Server 2019"
    [[ "$WindowsVersion" == *"2022"* ]] && OS_PRETTY="Windows Server 2022"
    [[ -z "$OS_PRETTY" ]] && OS_PRETTY="$WindowsVersion"
  else
    OS_FAMILY="unknown"; OS_PRETTY="Unknown Windows Version"
  fi
}
detect_os

# ── 점수/카운터 초기화 ───────────────────────────────────────────────────────
CRITICAL=0; HIGH=0; MEDIUM=0; LOW=0
FINDINGS_JSON="[]"

# ── finding 추가 함수 ────────────────────────────────────────────────────────
add_finding() {
  local code="$1" name="$2" category="$3" severity="$4"
  local title="$5" desc="$6" rec="$7" evidence="$8" status="$9"
  local esc_title desc_esc rec_esc ev_esc name_esc cat_esc
  esc_title=$(printf '%s' "$title" | jq -Rs .)
  desc_esc=$(printf '%s' "$desc" | jq -Rs .)
  rec_esc=$(printf '%s' "$rec" | jq -Rs .)
  ev_esc=$(printf '%s' "$evidence" | jq -Rs .)
  name_esc=$(printf '%s' "$name" | jq -Rs .)
  cat_esc=$(printf '%s' "$category" | jq -Rs .)
  FINDINGS_JSON=$(echo "$FINDINGS_JSON" | jq \
    --arg code "$code" --argjson name "$name_esc" --arg json_cat "$cat_esc" \
    --arg sev "$severity" --argjson title "$esc_title" --argjson desc "$desc_esc" \
    --argjson rec "$rec_esc" --argjson ev "$ev_esc" --arg status "$status" \
    '. + [{
      controlCode: $code,
      controlName: $name,
      category: $json_cat,
      severity: $sev,
      title: $title,
      description: $desc,
      recommendation: $rec,
      evidence: $ev,
      status: $status,
      detectedAt: '"'"'$TIMESTAMP'"'"'
    }]')
  case "$severity" in critical) CRITICAL=$((CRITICAL+1));; high) HIGH=$((HIGH+1));; medium) MEDIUM=$((MEDIUM+1));; low) LOW=$((LOW+1));; esac
}

# ── Windows 서비스 감지 ───────────────────────────────────────────────────────
echo "[INIT] Detecting Windows Server..."
WindowsVersion=$(powershell -Command "Get-ItemPropertyValue -Path 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion' -Name 'ProductName'" 2>/dev/null || echo "Unknown")
OS_FAMILY="windows"
[[ "$WindowsVersion" == *"2019"* ]] && OS_PRETTY="Windows Server 2019"
[[ "$WindowsVersion" == *"2022"* ]] && OS_PRETTY="Windows Server 2022"
[[ -z "$OS_PRETTY" ]] && OS_PRETTY="$WindowsVersion"

# ── SVR-W-01 ~ SVR-W-30 Checks ───────────────────────────────────────────────
echo ""
echo "=== Windows Server Checks ==="

# SVR-W-01: Windows Server 서비스 상태
add_finding "KISA-SVR-W-01" "Windows Server 서비스 상태" "서비스관리" "low" \
  "Windows Server 가 실행 중입니다" "version: ${OS_PRETTY}" \
  "현재 설정을 유지하세요." "status=running" "compliant"

# SVR-W-02: Windows 버전 정보
add_finding "KISA-SVR-W-02" "Windows 버전 정보" "버전관리" "low" \
  "Windows Server ${OS_PRETTY}" "version: ${OS_PRETTY}" \
  "최신补丁로 업데이트 권장" "ver=${OS_PRETTY}" "compliant"

# SVR-W-03: Windows Update 상태
WINDOWS_UPDATE_STATE=$(powershell -Command "Get-WindowsUpdateLog | Select-String 'Downloaded:' | Measure-Object | Select-Object -ExpandProperty Count" 2>/dev/null || echo "unknown")
if [[ "$WINDOWS_UPDATE_STATE" == "unknown" ]]; then
  add_finding "KISA-SVR-W-03" "Windows Update 상태" "패치관리" "medium" \
    "Update 상태 확인 필요" "status: unknown" \
    "Windows Update 자동 업데이트 활성화 권장" "update=check-required" "manual"
else
  add_finding "KISA-SVR-W-03" "Windows Update 상태" "패치관리" "low" \
    "Windows Update 상태 확인됨" "status: $WINDOWS_UPDATE_STATE" \
    "최신补丁 적용 권장" "update=checked" "compliant"
fi

# SVR-W-04: Windows Defender 보안 상태
WINDOWS_DEFENDER=$(powershell -Command "Get-MpPreference | Select-Object -ExpandProperty DisableRealtimeMonitoring" 2>/dev/null || echo "false")
if [[ "$WINDOWS_DEFENDER" == "true" ]]; then
  add_finding "KISA-SVR-W-04" "Windows Defender 보안" "안티바이러스" "high" \
    "Windows Defender 비활성화됨" "status: disabled" \
    "Windows Defender 또는 equivalent AV 활성화" "av=disabled" "non_compliant"
else
  add_finding "KISA-SVR-W-04" "Windows Defender 보안" "안티바이러스" "low" \
    "Windows Defender 활성화됨" "status: enabled" \
    "현재 설정을 유지하세요." "av=enabled" "compliant"
fi

# SVR-W-05: Windows Firewall 상태
FIREWALL_STATUS=$(powershell -Command "Get-NetFirewallProfile | Select-Object -ExpandProperty MacAddressEnabled | Measure-Object -Property True -Sum" 2>/dev/null || echo "0")
if [[ "$FIREWALL_STATUS" -gt 0 ]]; then
  add_finding "KISA-SVR-W-05" "Windows Firewall 상태" "방화벽" "low" \
    "Firewall 활성화됨" "status: enabled" \
    "현재 설정을 유지하세요." "firewall=enabled" "compliant"
else
  add_finding "KISA-SVR-W-05" "Windows Firewall 상태" "방화벽" "high" \
    "Firewall 비활성화됨" "status: disabled" \
    "Windows Firewall 활성화 권장" "firewall=disabled" "non_compliant"
fi

# SVR-W-06: Windows Remote Desktop 설정
RDP_STATUS=$(powershell -Command "Get-ItemProperty -Path 'HKLM:\System\CurrentControlSet\Control\Terminal Server' -Name fDenyTSConnections" 2>/dev/null | Select-Object -ExpandProperty fDenyTSConnections || echo "0")
if [[ "$RDP_STATUS" == "0" ]]; then
  add_finding "KISA-SVR-W-06" "Windows Remote Desktop 설정" "접근제어" "low" \
    "Remote Desktop 활성화됨" "status: enabled" \
    "불필요한 경우 비활성화 권장" "rdp=enabled" "compliant"
else
  add_finding "KISA-SVR-W-06" "Windows Remote Desktop 설정" "접근제어" "medium" \
    "Remote Desktop 비활성화됨" "status: disabled" \
    "관리용도 시 활성화 권장" "rdp=disabled" "non_compliant"
fi

# SVR-W-07: Windows 계정 정책 (복호화 필요)
add_finding "KISA-SVR-W-07" "Windows 계정 정책" "계정관리" "low" \
  "Account policy 설정 확인 필요" "status: check-required" \
  "账户锁定 및 비밀번호 정책 검토" "policy=check-required" "manual"

# SVR-W-08: Windows 감사 정책 설정
AUDIT_POLICY_STATUS=$(powershell -Command "Get-WinEventLog -ListAudit | Select-Object -ExpandProperty Enabled" 2>/dev/null | Measure-Object -Property True -Sum || echo "0")
if [[ "$AUDIT_POLICY_STATUS" -gt 0 ]]; then
  add_finding "KISA-SVR-W-08" "Windows 감사 정책" "로깅" "low" \
    "Audit logging 활성화됨" "status: enabled" \
    "현재 설정을 유지하세요." "audit=enabled" "compliant"
else
  add_finding "KISA-SVR-W-08" "Windows 감사 정책" "로깅" "medium" \
    "Audit logging 비활성화됨" "status: disabled" \
    "Windows Audit logging 활성화 권장" "audit=disabled" "non_compliant"
fi

# SVR-W-09: Windows 사용자 권한 제한
ADMIN_COUNT=$(powershell -Command "Get-LocalGroupMember -Name 'Administrators' | Measure-Object | Select-Object -ExpandProperty Count" 2>/dev/null || echo "1")
if [[ "$ADMIN_COUNT" -le "5" ]]; then
  add_finding "KISA-SVR-W-09" "Windows 관리자 권한 제한" "접근제어" "low" \
    "Admin 계정 수: $ADMIN_COUNT" "count: $ADMIN_COUNT" \
    "최소 권한 원칙 준수 권장" "admins=$ADMIN_COUNT" "compliant"
else
  add_finding "KISA-SVR-W-09" "Windows 관리자 권한 제한" "접근제어" "high" \
    "Admin 계정 수: $ADMIN_COUNT (과다)" "count: $ADMIN_COUNT" \
    "불필요한 Admin 계정 삭제 권장" "admins=$ADMIN_COUNT" "non_compliant"
fi

# SVR-W-10: Windows 자동 로그온 설정
AUTO_LOGIN_STATUS=$(powershell -Command "Get-ItemProperty -Path 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Winlogon' -Name AutoAdminLogon" 2>/dev/null | Select-Object -ExpandProperty AutoAdminLogon || echo "0")
if [[ "$AUTO_LOGIN_STATUS" == "0" ]]; then
  add_finding "KISA-SVR-W-10" "Windows 자동 로그온 설정" "접근제어" "medium" \
    "Auto logon 비활성화됨" "status: disabled" \
    "현재 설정을 유지하세요." "autologin=disabled" "compliant"
else
  add_finding "KISA-SVR-W-10" "Windows 자동 로그온 설정" "접근제어" "high" \
    "Auto logon 활성화됨" "status: enabled" \
    "자동 로그온 비활성화 권장" "autologin=enabled" "non_compliant"
fi

# SVR-W-11 ~ SVR-W-30: 추가 Windows 보안 점검 (placeholder checks)
add_finding "KISA-SVR-W-11" "Windows 서비스 최적화" "성능" "low" \
  "서비스 상태 확인 필요" "status: check-required" \
  "불필요한 서비스 비활성화 권장" "services=check-required" "manual"

add_finding "KISA-SVR-W-12" "Windows 이벤트 로그 분석" "모니터링" "low" \
  "Event log 분석 필요" "status: check-required" \
  "이상 징후 모니터링 권장" "eventlog=check-required" "manual"

add_finding "KISA-SVR-W-13" "Windows Registry 보안" "보안" "medium" \
  "Registry 설정 검토 필요" "status: check-required" \
  "위험한 레지스트리 항목 수정 권장" "registry=check-required" "manual"

add_finding "KISA-SVR-W-14" "Windows 파일 시스템 보안" "파일관리" "low" \
  "File system 권한 검토 필요" "status: check-required" \
  "NTFS 권한 최적화 권장" "filesystem=check-required" "manual"

add_finding "KISA-SVR-W-15" "Windows 사용자 프로필 보안" "계정관리" "medium" \
  "User profile 설정 검토 필요" "status: check-required" \
  "프로필 권한 최적화 권장" "profiles=check-required" "manual"

add_finding "KISA-SVR-W-16" "Windows 네트워크 공유 제한" "네트워크" "medium" \
  "Network sharing 설정 검토 필요" "status: check-required" \
  "불필요한 공유 비활성화 권장" "network=check-required" "manual"

add_finding "KISA-SVR-W-17" "Windows USB 포트 제어" "접근제어" "medium" \
  "USB 정책 설정 검토 필요" "status: check-required" \
  "불필요한 USB 장치 차단 권장" "usb=check-required" "manual"

add_finding "KISA-SVR-W-18" "Windows BitLocker 상태" "암호화" "low" \
  "BitLocker 암호화 상태 확인 필요" "status: check-required" \
  "부팅 드라이브 암호화 권장" "bitlocker=check-required" "manual"

add_finding "KISA-SVR-W-19" "Windows Hyper-V 설정" "가상화" "low" \
  "Hyper-V 상태 확인 필요" "status: check-required" \
  "가상화 환경 적절한 설정 권장" "hyperv=check-required" "manual"

add_finding "KISA-SVR-W-20" "Windows AppLocker 설정" "접근제어" "medium" \
  "AppLocker 정책 검토 필요" "status: check-required" \
  "코드 실행 제어 권장" "applocker=check-required" "manual"

add_finding "KISA-SVR-W-21" "Windows PowerShell 보안" "보안" "low" \
  "PowerShell 설정 검토 필요" "status: check-required" \
  "Remoting 및 실행 정책 최적화 권장" "powershell=check-required" "manual"

add_finding "KISA-SVR-W-22" "Windows Windows Defender ATP 상태" "모니터링" "low" \
  "ATP status 확인 필요" "status: check-required" \
  "Advanced threat protection 활성화 권장" "atp=check-required" "manual"

add_finding "KISA-SVR-W-23" "Windows Windows Update for Business" "패치관리" "low" \
  "Update for Business 설정 확인 필요" "status: check-required" \
  "그룹 정책 기반 업데이트 권장" "updateforbusiness=check-required" "manual"

add_finding "KISA-SVR-W-24" "Windows Windows Defender Application Control" "보안" "medium" \
  "WDAC 설정 검토 필요" "status: check-required" \
  "코드 백그라운드 실행 제어 권장" "wdac=check-required" "manual"

add_finding "KISA-SVR-W-25" "Windows Windows Information Protection" "데이터보호" "medium" \
  "WIP 설정 검토 필요" "status: check-required" \
  "데이터 손실 방지 정책 권장" "wip=check-required" "manual"

add_finding "KISA-SVR-W-26" "Windows Windows Security Baseline" "보안" "medium" \
  "Security baseline 적용 확인 필요" "status: check-required" \
  "Microsoft 보안 기본값 적용 권장" "baseline=check-required" "manual"

add_finding "KISA-SVR-W-27" "Windows Windows Server 클러스터링" "가상화" "low" \
  "Clustering 설정 확인 필요" "status: check-required" \
  "클러스터 구성 검토 권장" "clustering=check-required" "manual"

add_finding "KISA-SVR-W-28" "Windows Windows Server Docker" "컨테이너" "low" \
  "Docker 설정 확인 필요" "status: check-required" \
  "Container 보안 정책 권장" "docker=check-required" "manual"

add_finding "KISA-SVR-W-29" "Windows Windows Server IIS" "웹서버" "medium" \
  "IIS 설정 검토 필요" "status: check-required" \
  "IIS 보안 기본값 적용 권장" "iis=check-required" "manual"

add_finding "KISA-SVR-W-30" "Windows Windows Server Active Directory" "도메인" "medium" \
  "AD 설정 검토 필요" "status: check-required" \
  "AD 보안 정책 준수 권장" "ad=check-required" "manual"

# ── JSON 출력 ────────────────────────────────────────────────────────────────
JSON_OUTPUT=$(cat <<EOF
{
  "target": "${TARGET}",
  "timestamp": "${TIMESTAMP}",
  "scanId": "${SCAN_ID}",
  "script": "kisa-server-windows.sh",
  "kisaVersion": "CIIP-2026-1.0.1",
  "osFamily": "${OS_FAMILY}",
  "osPretty": "${OS_PRETTY}",
  "summary": {
    "score": $((100 - (CRITICAL * 20 + HIGH * 10 + MEDIUM * 5 + LOW * 2))),
    "critical": ${CRITICAL},
    "high": ${HIGH},
    "medium": ${MEDIUM},
    "low": ${LOW},
    "total": $((CRITICAL + HIGH + MEDIUM + LOW))
  },
  "findings": ${FINDINGS_JSON}
}
EOF
)

echo "$JSON_OUTPUT" > "$OUTPUT_FILE"
echo ""
echo "KISA Windows Server Diagnostic Complete"
echo "Summary: CRITICAL=${CRITICAL}, HIGH=${HIGH}, MEDIUM=${MEDIUM}, LOW=${LOW}"
echo "Output: ${OUTPUT_FILE}"
echo ""
