#!/bin/bash
# SecuAudit Linux Server Diagnostic Script v2.3
# Checks: Password Policy, File Permissions, SSH Config, Service Hardening, etc.

OUTPUT_FILE="secuaudit-server-$(date +%Y%m%d_%H%M%S).json"
TARGET=$(hostname)
TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%SZ")

CRITICAL=0
HIGH=0
MEDIUM=0
LOW=0
FINDINGS="[]"

add_finding() {
  local severity="$1"
  local category="$2"
  local title="$3"
  local description="$4"
  local recommendation="$5"
  local status="$6"

  FINDINGS=$(echo "$FINDINGS" | jq --arg sev "$severity" --arg cat "$category" --arg title "$title" --arg desc "$description" --arg rec "$recommendation" --arg status "$status" \
    '. + [{"severity": $sev, "category": $cat, "title": $title, "description": $desc, "recommendation": $rec, "status": $status}]')

  case "$severity" in
    critical) CRITICAL=$((CRITICAL + 1)) ;;
    high) HIGH=$((HIGH + 1)) ;;
    medium) MEDIUM=$((MEDIUM + 1)) ;;
    low) LOW=$((LOW + 1)) ;;
  esac
}

# 1. Password Policy
if [ -f /etc/login.defs ]; then
  PASS_MAX_DAYS=$(grep "^PASS_MAX_DAYS" /etc/login.defs | awk '{print $2}')
  if [ "$PASS_MAX_DAYS" -gt 90 ] 2>/dev/null; then
    add_finding "high" "access_control" "비밀번호 최대 사용기간 초과" "현재 설정: ${PASS_MAX_DAYS}일 (권장: 90일 이하)" "PASS_MAX_DAYS를 90 이하로 설정하세요." "non_compliant"
  else
    add_finding "low" "access_control" "비밀번호 최대 사용기간 적합" "현재 설정: ${PASS_MAX_DAYS}일" "현재 설정을 유지하세요." "compliant"
  fi
else
  add_finding "medium" "access_control" "login.defs 파일 없음" "비밀번호 정책 설정 파일을 찾을 수 없습니다." "/etc/login.defs 파일을 확인하세요." "non_compliant"
fi

# 2. SSH Configuration
if [ -f /etc/ssh/sshd_config ]; then
  PERMIT_ROOT=$(grep -i "^PermitRootLogin" /etc/ssh/sshd_config | awk '{print $2}')
  if [ "$PERMIT_ROOT" = "yes" ]; then
    add_finding "critical" "access_control" "SSH Root 로그인 허용" "root 계정으로 SSH 로그인이 허용되어 있습니다." "PermitRootLogin no로 설정하세요." "non_compliant"
  else
    add_finding "low" "access_control" "SSH Root 로그인 차단" "root 계정으로 SSH 로그인이 차단되어 있습니다." "현재 설정을 유지하세요." "compliant"
  fi

  PASSWORD_AUTH=$(grep -i "^PasswordAuthentication" /etc/ssh/sshd_config | awk '{print $2}')
  if [ "$PASSWORD_AUTH" = "yes" ]; then
    add_finding "medium" "access_control" "SSH 비밀번호 인증 허용" "비밀번호 기반 SSH 인증이 활성화되어 있습니다." "PasswordAuthentication no로 설정하고 공개키 인증을 사용하세요." "non_compliant"
  else
    add_finding "low" "access_control" "SSH 공개키 인증 사용" "공개키 기반 SSH 인증이 활성화되어 있습니다." "현재 설정을 유지하세요." "compliant"
  fi
else
  add_finding "high" "access_control" "SSH 설정 파일 없음" "sshd_config 파일을 찾을 수 없습니다." "SSH 서버 설정을 확인하세요." "non_compliant"
fi

# 3. File Permissions
if [ -f /etc/passwd ]; then
  PASSWD_PERM=$(stat -c %a /etc/passwd 2>/dev/null)
  if [ "$PASSWD_PERM" != "644" ]; then
    add_finding "high" "data_protection" "/etc/passwd 파일 권한 취약" "현재 권한: ${PASSWD_PERM} (권장: 644)" "chmod 644 /etc/passwd로 설정하세요." "non_compliant"
  else
    add_finding "low" "data_protection" "/etc/passwd 파일 권한 적합" "현재 권한: 644" "현재 설정을 유지하세요." "compliant"
  fi
fi

if [ -f /etc/shadow ]; then
  SHADOW_PERM=$(stat -c %a /etc/shadow 2>/dev/null)
  if [ "$SHADOW_PERM" != "640" ] && [ "$SHADOW_PERM" != "600" ] && [ "$SHADOW_PERM" != "000" ]; then
    add_finding "critical" "data_protection" "/etc/shadow 파일 권한 취약" "현재 권한: ${SHADOW_PERM} (권장: 640 또는 600)" "chmod 640 /etc/shadow로 설정하세요." "non_compliant"
  else
    add_finding "low" "data_protection" "/etc/shadow 파일 권한 적합" "현재 권한: ${SHADOW_PERM}" "현재 설정을 유지하세요." "compliant"
  fi
fi

# 4. Firewall Status
if command -v ufw &> /dev/null; then
  UFW_STATUS=$(ufw status 2>/dev/null | head -1)
  if echo "$UFW_STATUS" | grep -q "inactive"; then
    add_finding "high" "network_security" "방화벽 비활성화 (UFW)" "UFW 방화벽이 비활성화되어 있습니다." "ufw enable으로 방화벽을 활성화하세요." "non_compliant"
  else
    add_finding "low" "network_security" "방화벽 활성화 (UFW)" "UFW 방화벽이 활성화되어 있습니다." "현재 설정을 유지하세요." "compliant"
  fi
elif command -v firewall-cmd &> /dev/null; then
  FW_STATUS=$(firewall-cmd --state 2>/dev/null)
  if [ "$FW_STATUS" != "running" ]; then
    add_finding "high" "network_security" "방화벽 비활성화 (firewalld)" "firewalld가 실행 중이지 않습니다." "systemctl enable --now firewalld로 활성화하세요." "non_compliant"
  else
    add_finding "low" "network_security" "방화벽 활성화 (firewalld)" "firewalld가 실행 중입니다." "현재 설정을 유지하세요." "compliant"
  fi
else
  add_finding "medium" "network_security" "방화벽 상태 확인 불가" "설치된 방화벽 관리 도구를 찾을 수 없습니다." "ufw 또는 firewalld를 설치하세요." "non_compliant"
fi

# 5. Unnecessary Services
ACTIVE_SERVICES=$(systemctl list-units --type=service --state=running --no-pager --no-legend 2>/dev/null | wc -l)
if [ "$ACTIVE_SERVICES" -gt 30 ] 2>/dev/null; then
  add_finding "medium" "system_hardening" "불필요한 서비스 다수 실행 중" "실행 중인 서비스: ${ACTIVE_SERVICES}개" "불필요한 서비스를 중지하고 비활성화하세요." "non_compliant"
else
  add_finding "low" "system_hardening" "실행 중인 서비스 적정" "실행 중인 서비스: ${ACTIVE_SERVICES}개" "현재 설정을 유지하세요." "compliant"
fi

# 6. Log Management
if [ -d /var/log ]; then
  LOG_SIZE=$(du -sm /var/log 2>/dev/null | awk '{print $1}')
  if [ "$LOG_SIZE" -gt 1000 ] 2>/dev/null; then
    add_finding "medium" "logging" "로그 파일 크기 과다" "/var/log 크기: ${LOG_SIZE}MB" "로그 순환 설정(logrotate)을 확인하세요." "non_compliant"
  else
    add_finding "low" "logging" "로그 파일 크기 적정" "/var/log 크기: ${LOG_SIZE}MB" "현재 설정을 유지하세요." "compliant"
  fi
fi

# 7. Kernel Parameters
if [ -f /proc/sys/kernel/randomize_va_space ]; then
  ASLR=$(cat /proc/sys/kernel/randomize_va_space)
  if [ "$ASLR" -lt 2 ] 2>/dev/null; then
    add_finding "high" "system_hardening" "ASLR 비활성화 또는 부분 활성화" "ASLR 설정: ${ASLR} (권장: 2)" "sysctl -w kernel.randomize_va_space=2로 설정하세요." "non_compliant"
  else
    add_finding "low" "system_hardening" "ASLR 활성화" "ASLR 설정: ${ASLR}" "현재 설정을 유지하세요." "compliant"
  fi
fi

# Calculate score
TOTAL=$((CRITICAL + HIGH + MEDIUM + LOW))
if [ "$TOTAL" -gt 0 ]; then
  SCORE=$(( (LOW * 100 + MEDIUM * 75 + HIGH * 50) / (TOTAL > 0 ? TOTAL : 1) ))
else
  SCORE=0
fi

# Generate JSON output
jq -n \
  --arg target "$TARGET" \
  --arg timestamp "$TIMESTAMP" \
  --argjson score "$SCORE" \
  --argjson critical "$CRITICAL" \
  --argjson high "$HIGH" \
  --argjson medium "$MEDIUM" \
  --argjson low "$LOW" \
  --argjson findings "$FINDINGS" \
  '{
    target: $target,
    timestamp: $timestamp,
    script: "secuaudit-server.sh v2.3",
    summary: {
      score: $score,
      critical: $critical,
      high: $high,
      medium: $medium,
      low: $low,
      total: ($critical + $high + $medium + $low)
    },
    findings: $findings
  }' > "$OUTPUT_FILE"

echo "✅ 진단 완료: $OUTPUT_FILE"
echo "📊 점수: $SCORE점 (치명:$CRITICAL, 높음:$HIGH, 보통:$MEDIUM, 낮음:$LOW)"
echo "📁 결과 파일을 SecuAudit에 업로드하세요."
