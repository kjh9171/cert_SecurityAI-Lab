#!/bin/bash
# SecuAudit Endpoint Diagnostic Script v1.1
# Checks: Antivirus, Patch Level, USB Security, Screen Lock

OUTPUT_FILE="secuaudit-endpoint-$(date +%Y%m%d_%H%M%S).json"
TARGET=$(hostname)
TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
CRITICAL=0; HIGH=0; MEDIUM=0; LOW=0; FINDINGS="[]"

add_finding() {
  local severity="$1" category="$2" title="$3" desc="$4" rec="$5" status="$6"
  FINDINGS=$(echo "$FINDINGS" | jq --arg sev "$severity" --arg cat "$category" --arg title "$title" --arg desc "$desc" --arg rec "$rec" --arg status "$status" \
    '. + [{"severity": $sev, "category": $cat, "title": $title, "description": $desc, "recommendation": $rec, "status": $status}]')
  case "$severity" in critical) CRITICAL=$((CRITICAL+1));; high) HIGH=$((HIGH+1));; medium) MEDIUM=$((MEDIUM+1));; low) LOW=$((LOW+1));; esac
}

# 1. Antivirus Check
if command -v clamscan &> /dev/null; then
  add_finding "low" "malware_protection" "안티바이러스 설치됨 (ClamAV)" "ClamAV가 설치되어 있습니다." "정기적으로 바이러스 정의를 업데이트하세요." "compliant"
else
  add_finding "high" "malware_protection" "안티바이러스 미설치" "설치된 안티바이러스를 찾을 수 없습니다." "ClamAV 또는 상용 안티바이러스를 설치하세요." "non_compliant"
fi

# 2. Screen Lock (GNOME)
if command -v gsettings &> /dev/null; then
  SCREEN_LOCK=$(gsettings get org.gnome.desktop.screensaver lock-enabled 2>/dev/null)
  if [ "$SCREEN_LOCK" != "true" ]; then
    add_finding "medium" "access_control" "화면 잠금 비활성화" "화면 잠금이 비활성화되어 있습니다." "화면 잠금을 활성화하세요." "non_compliant"
  else
    add_finding "low" "access_control" "화면 잠금 활성화" "화면 잠금이 활성화되어 있습니다." "현재 설정을 유지하세요." "compliant"
  fi
fi

# 3. USB Storage
USB_STORAGE=$(cat /proc/sys/kernel/modprobe 2>/dev/null)
if lsmod 2>/dev/null | grep -q "usb_storage"; then
  add_finding "medium" "physical_security" "USB 스토리지 모듈 로드됨" "usb_storage 커널 모듈이 로드되어 있습니다." "불필요한 경우 modprobe -r usb_storage하세요." "non_compliant"
else
  add_finding "low" "physical_security" "USB 스토리지 모듈 미로드" "usb_storage 커널 모듈이 로드되어 있지 않습니다." "현재 설정을 유지하세요." "compliant"
fi

# 4. System Updates
if command -v apt &> /dev/null; then
  UPDATABLE=$(apt list --upgradable 2>/dev/null | grep -c "upgradable" || true)
  if [ "$UPDATABLE" -gt 20 ]; then
    add_finding "high" "system_hardening" "다수 패키지 업데이트 가능" "${UPDATABLE}개의 패키지가 업데이트 가능합니다." "apt upgrade로 시스템을 업데이트하세요." "non_compliant"
  else
    add_finding "low" "system_hardening" "시스템 업데이트 상태 양호" "업데이트 가능 패키지: ${UPDATABLE}개" "정기적으로 업데이트하세요." "compliant"
  fi
elif command -v yum &> /dev/null; then
  UPDATABLE=$(yum check-update 2>/dev/null | grep -c "^[a-z]" || true)
  if [ "$UPDATABLE" -gt 20 ]; then
    add_finding "high" "system_hardening" "다수 패키지 업데이트 가능" "${UPDATABLE}개의 패키지가 업데이트 가능합니다." "yum update로 시스템을 업데이트하세요." "non_compliant"
  else
    add_finding "low" "system_hardening" "시스템 업데이트 상태 양호" "업데이트 가능 패키지: ${UPDATABLE}개" "정기적으로 업데이트하세요." "compliant"
  fi
fi

# 5. Sudo Configuration
if [ -f /etc/sudoers ]; then
  if grep -q "NOPASSWD" /etc/sudoers 2>/dev/null; then
    add_finding "high" "access_control" "NOPASSWD sudo 설정" "일부 사용자가 비밀번호 없이 sudo를 사용할 수 있습니다." "NOPASSWD 설정을 제거하세요." "non_compliant"
  else
    add_finding "low" "access_control" "sudo 비밀번호 요구" "sudo 사용 시 비밀번호가 요구됩니다." "현재 설정을 유지하세요." "compliant"
  fi
fi

TOTAL=$((CRITICAL + HIGH + MEDIUM + LOW))
SCORE=$(( TOTAL > 0 ? (LOW * 100 + MEDIUM * 75 + HIGH * 50) / TOTAL : 0 ))

jq -n --arg target "$TARGET" --arg timestamp "$TIMESTAMP" --argjson score "$SCORE" \
  --argjson critical "$CRITICAL" --argjson high "$HIGH" --argjson medium "$MEDIUM" --argjson low "$LOW" \
  --argjson findings "$FINDINGS" \
  '{target:$target,timestamp:$timestamp,script:"secuaudit-endpoint.sh v1.1",summary:{score:$score,critical:$critical,high:$high,medium:$medium,low:$low,total:($critical+$high+$medium+$low)},findings:$findings}' > "$OUTPUT_FILE"

echo "✅ 진단 완료: $OUTPUT_FILE"
echo "📊 점수: $SCORE점 (치명:$CRITICAL, 높음:$HIGH, 보통:$MEDIUM, 낮음:$LOW)"
