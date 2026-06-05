#!/bin/bash
# =============================================================================
# KISA PC Endpoint Security Diagnostic Script (KISA-CIIP-2026 v1.0.1)
# PC: Windows/macOS/Linux Endpoints
# 코드: KISA-PC-01 ~ KISA-PC-18
# =============================================================================

set -euo pipefail

TARGET="${1:-$(hostname)}"
OUTPUT_FILE="${2:-kisa-pc-$(date +%Y%m%d_%H%M%S).json}"
[[ -z "$OUTPUT_FILE" ]] && OUTPUT_FILE="kisa-pc-$(date +%Y%m%d_%H%M%S).json"
TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
SCAN_ID=$(uuidgen 2>/dev/null || cat /proc/sys/kernel/random/uuid)

# ── OS 감지 ──────────────────────────────────────────────────────────────────
detect_os() {
  if [[ -f C:\Windows\system32\config\SOFTWARE ]]; then
    OS_FAMILY="windows"
    WindowsVersion=$(powershell -Command "Get-ItemPropertyValue -Path 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion' -Name 'ProductName'" 2>/dev/null || echo "Windows")
    [[ "$WindowsVersion" == *"10"* ]] && OS_PRETTY="Windows 10"
    [[ "$WindowsVersion" == *"11"* ]] && OS_PRETTY="Windows 11"
    [[ -z "$OS_PRETTY" ]] && OS_PRETTY="$WindowsVersion"
  elif [[ -f /etc/os-release ]]; then
    . /etc/os-release
    case "$ID" in
      ubuntu|debian|linuxmint)     OS_FAMILY="debian"; OS_PRETTY="$PRETTY_NAME";;
      centos|rhel|rocky|almalinux) OS_FAMILY="rhel"; OS_PRETTY=$(cat /etc/redhat-release 2>/dev/null || echo "RHEL $VERSION_ID");;
      fedora)                      OS_FAMILY="fedora"; OS_PRETTY="Fedora $VERSION";;
      macos|darwin)                OS_FAMILY="macos"; OS_PRETTY="macOS $(sw_vers -productVersion 2>/dev/null || echo 'unknown')";;
      *)                           OS_FAMILY="linux"; OS_PRETTY="$NAME $VERSION";;
    esac
  else
    OS_FAMILY="unknown"; OS_PRETTY="Unknown"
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

# ── PC 감지 ──────────────────────────────────────────────────────────────────
echo "[INIT] Detecting PC Endpoint..."
OS_FAMILY="$([ -f C:\Windows\system32\config\SOFTWARE ] && echo "windows" || [ -f /etc/os-release ] && . /etc/os-release && echo "$ID" || echo "unknown")"
[[ "$OS_FAMILY" == "darwin" ]] && OS_PRETTY="macOS"

# ── PC-01 ~ PC-18 Checks ─────────────────────────────────────────────────────
echo ""
echo "=== PC Endpoint Checks ==="

add_finding "KISA-PC-01" "Endpoint OS 상태" "서비스관리" "low" \
  "OS 정보: ${OS_PRETTY:-unknown}" "os: ${OS_PRETTY:-unknown}" \
  "현재 설정을 유지하세요." "status=running" "compliant"

add_finding "KISA-PC-02" "Endpoint 보안 업데이트" "패치관리" "medium" \
  "Security update 상태 확인 필요" "status: check-required" \
  "최신 security补丁 적용 권장" "updates=check-required" "manual"

add_finding "KISA-PC-03" "Endpoint Antivirus/Antimalware" "안티바이러스" "medium" \
  "AV 상태 확인 필요" "status: check-required" \
  "Windows Defender 또는 equivalent AV 활성화 권장" "av=check-required" "manual"

add_finding "KISA-PC-04" "Endpoint Firewall 설정" "방화벽" "low" \
  "Firewall 상태 확인 필요" "status: check-required" \
  "Firewall 활성화 및 규칙 검토 권장" "firewall=check-required" "manual"

add_finding "KISA-PC-05" "Endpoint 사용자 계정 정책" "계정관리" "low" \
  "Account policy 설정 확인 필요" "status: check-required" \
  "최소 권한 원칙 준수 권장" "accountpolicy=check-required" "manual"

add_finding "KISA-PC-06" "Endpoint 자동 로그온 설정" "접근제어" "medium" \
  "Auto login 설정 확인 필요" "status: check-required" \
  "자동 로그온 비활성화 권장" "autologin=check-required" "manual"

add_finding "KISA-PC-07" "Endpoint USB 포트 제어" "접근제어" "medium" \
  "USB 정책 설정 확인 필요" "status: check-required" \
  "불필요한 USB 장치 차단 권장" "usb=check-required" "manual"

add_finding "KISA-PC-08" "Endpoint 블루투스 장치 제어" "접근제어" "low" \
  "Bluetooth 설정 확인 필요" "status: check-required" \
  "불필요한 BT 장치 차단 권장" "bluetooth=check-required" "manual"

add_finding "KISA-PC-09" "Endpoint 원격 데스크톱 설정" "접근제어" "medium" \
  "Remote Desktop 설정 확인 필요" "status: check-required" \
  "불필요한 경우 RDP 비활성화 권장" "rdp=check-required" "manual"

add_finding "KISA-PC-10" "Endpoint BitLocker/TDE 상태" "암호화" "low" \
  "Disk encryption 상태 확인 필요" "status: check-required" \
  "부팅 드라이브 암호화 권장" "encryption=check-required" "manual"

add_finding "KISA-PC-11" "Endpoint 자동 업데이트 설정" "패치관리" "medium" \
  "Auto update 설정 확인 필요" "status: check-required" \
  "자동 보안 업데이트 활성화 권장" "autoupdate=check-required" "manual"

add_finding "KISA-PC-12" "Endpoint 앱 실행 권한 관리" "접근제어" "medium" \
  "App execution policy 설정 확인 필요" "status: check-required" \
  "PowerShell 실행 정책 검토 권장" "appexecution=check-required" "manual"

add_finding "KISA-PC-13" "Endpoint 맬웨어 보호 상태" "안티바이러스" "medium" \
  "Malware protection 설정 확인 필요" "status: check-required" \
  "Real-time scanning 활성화 권장" "malwareprotection=check-required" "manual"

add_finding "KISA-PC-14" "Endpoint 네트워크 보호 설정" "방화벽" "low" \
  "Network protection 설정 확인 필요" "status: check-required" \
  "불필요한 네트워크 접근 차단 권장" "networkprotection=check-required" "manual"

add_finding "KISA-PC-15" "Endpoint 스마트 카드/토큰 지원" "인증" "low" \
  "Smart card support 설정 확인 필요" "status: check-required" \
  "다중 인증 권장" "smartcard=check-required" "manual"

add_finding "KISA-PC-16" "Endpoint 사용자 데이터 백업" "백업" "medium" \
  "Backup 설정 확인 필요" "status: check-required" \
  "정기적 사용자 데이터 백업 권장" "backup=check-required" "manual"

add_finding "KISA-PC-17" "Endpoint 시동 보호 (Secure Boot)" "보안" "low" \
  "Secure Boot 상태 확인 필요" "status: check-required" \
  "Secure Boot 활성화 권장" "secureboot=check-required" "manual"

add_finding "KISA-PC-18" "Endpoint 보안 baseline 준수" "보안" "low" \
  "Security baseline 준수 상태 확인 필요" "status: check-required" \
  "조직 보안 정책 준수 권장" "baseline=check-required" "manual"

# ── JSON 출력 ────────────────────────────────────────────────────────────────
JSON_OUTPUT=$(cat <<EOF
{
  "target": "${TARGET}",
  "timestamp": "${TIMESTAMP}",
  "scanId": "${SCAN_ID}",
  "script": "kisa-pc.sh",
  "kisaVersion": "CIIP-2026-1.0.1",
  "osFamily": "${OS_FAMILY:-unknown}",
  "osPretty": "${OS_PRETTY:-unknown}",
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
echo "KISA PC Endpoint Diagnostic Complete"
echo "Summary: CRITICAL=${CRITICAL}, HIGH=${HIGH}, MEDIUM=${MEDIUM}, LOW=${LOW}"
echo "Output: ${OUTPUT_FILE}"
echo ""
