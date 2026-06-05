#!/bin/bash
# =============================================================================
# CERT SecuAudit - KISA Linux Server Diagnostic Script v3.0
# =============================================================================
# KISA 가이드라인 기반 Linux 서버 보안 점검 스크립트
# - 주요정보통신기반시설 기술적 취약점 분석·평가 가이드 (2023)
# - 서버 보안취약점 점검 가이드라인 (KISA)
# - ISMS-P 인증 통제항목 매핑
#
# 사용법: sudo ./kisa-server-linux.sh [--target NAME] [--output FILE]
# 지원 OS: Ubuntu 18.04+, Debian 10+, CentOS 7+, RHEL 7+, Rocky 8+, Amazon Linux 2+
# 출력: KISA 제어코드 매핑 JSON (target, timestamp, summary, findings[])
# =============================================================================

set -uo pipefail

# ── 인자 처리 ────────────────────────────────────────────────
TARGET="${HOSTNAME:-$(hostname)}"
OUTPUT_FILE=""
while [[ $# -gt 0 ]]; do
  case "$1" in
    --target) TARGET="$2"; shift 2;;
    --output) OUTPUT_FILE="$2"; shift 2;;
    *) shift;;
  esac
done
[[ -z "$OUTPUT_FILE" ]] && OUTPUT_FILE="kisa-server-linux-$(date +%Y%m%d_%H%M%S).json"
TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
SCAN_ID=$(uuidgen 2>/dev/null || cat /proc/sys/kernel/random/uuid)

# ── OS 감지 ──────────────────────────────────────────────────
detect_os() {
  if [[ -f /etc/os-release ]]; then
    . /etc/os-release
    OS_ID="${ID:-unknown}"
    OS_VERSION="${VERSION_ID:-unknown}"
    OS_PRETTY="${PRETTY_NAME:-${ID} ${VERSION_ID}}"
  elif [[ -f /etc/redhat-release ]]; then
    OS_ID="rhel"; OS_VERSION=$(cat /etc/redhat-release | grep -oE '[0-9]+\.[0-9]+' | head -1)
    OS_PRETTY=$(cat /etc/redhat-release)
  else
    OS_ID="unknown"; OS_VERSION="unknown"; OS_PRETTY="Unknown Linux"
  fi
  OS_FAMILY="debian"
  [[ "${OS_ID}" =~ (rhel|centos|rocky|almalinux|amazon|ol|fedora) ]] && OS_FAMILY="rhel"
}
detect_os

# ── 패키지 매니저 명령 ────────────────────────────────────────
PKG_QUERY="dpkg -l"
PKG_AUDIT="dpkg --audit"
if [[ "${OS_FAMILY}" == "rhel" ]]; then
  PKG_QUERY="rpm -qa"
  PKG_AUDIT="rpm -Va"
fi

# ── 점수/카운터 초기화 ────────────────────────────────────────
CRITICAL=0; HIGH=0; MEDIUM=0; LOW=0
FINDINGS_JSON="[]"

# ── finding 추가 함수 ─────────────────────────────────────────
# args: control_code control_name category severity title desc recommendation evidence status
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
    --arg code "$code" --argjson name "$name_esc" --argjson cat "$cat_esc" \
    --arg sev "$severity" --argjson title "$esc_title" --argjson desc "$desc_esc" \
    --argjson rec "$rec_esc" --argjson ev "$ev_esc" --arg status "$status" \
    '. + [{
      controlCode: $code,
      controlName: $name,
      category: $cat,
      severity: $sev,
      title: $title,
      description: $desc,
      recommendation: $rec,
      evidence: $ev,
      status: $status,
      detectedAt: "'"$TIMESTAMP"'"
    }]')
  case "$severity" in
    critical) CRITICAL=$((CRITICAL+1));;
    high) HIGH=$((HIGH+1));;
    medium) MEDIUM=$((MEDIUM+1));;
    low) LOW=$((LOW+1));;
  esac
}

# ── 점검 시작 ────────────────────────────────────────────────
echo "🔒 CERT SecuAudit KISA Linux Server v3.0"
echo "🎯 대상: ${TARGET} | OS: ${OS_PRETTY}"
echo "📅 ${TIMESTAMP}"
echo ""

# =============================================================================
# KISA-SVR-001: SSH Root 로그인 제한
# =============================================================================
echo "[1/30] KISA-SVR-001 SSH Root 로그인 제한..."
if [[ -f /etc/ssh/sshd_config ]]; then
  PERMIT_ROOT=$(grep -i "^[[:space:]]*PermitRootLogin" /etc/ssh/sshd_config | awk '{print $2}' | tail -1)
  if [[ -z "$PERMIT_ROOT" ]]; then
    PERMIT_ROOT=$(sshd -T 2>/dev/null | grep -i "^permitrootlogin" | awk '{print $2}' | tail -1)
  fi
  PERMIT_ROOT="${PERMIT_ROOT:-yes}"
  if [[ "$PERMIT_ROOT" == "yes" ]]; then
    add_finding "KISA-SVR-001" "SSH Root 로그인 제한" "계정관리" "high" \
      "SSH Root 로그인 허용" "PermitRootLogin이 ${PERMIT_ROOT}로 설정되어 root 원격접속이 가능합니다." \
      "/etc/ssh/sshd_config에서 PermitRootLogin no 설정 후 systemctl restart sshd" \
      "PermitRootLogin ${PERMIT_ROOT}" "non_compliant"
  else
    add_finding "KISA-SVR-001" "SSH Root 로그인 제한" "계정관리" "low" \
      "SSH Root 로그인 차단" "PermitRootLogin이 ${PERMIT_ROOT}로 설정되어 있습니다." \
      "현재 설정을 유지하세요." \
      "PermitRootLogin ${PERMIT_ROOT}" "compliant"
  fi
else
  add_finding "KISA-SVR-001" "SSH Root 로그인 제한" "계정관리" "high" \
    "SSH 설정 파일 없음" "/etc/ssh/sshd_config 파일을 찾을 수 없습니다." \
    "OpenSSH 서버를 설치하고 설정하세요." "" "non_compliant"
fi

# =============================================================================
# KISA-SVR-002: SSH PasswordAuthentication 비활성화 (키 기반 인증 권장)
# =============================================================================
echo "[2/30] KISA-SVR-002 SSH 비밀번호 인증 제한..."
if [[ -f /etc/ssh/sshd_config ]]; then
  PASSWORD_AUTH=$(grep -i "^[[:space:]]*PasswordAuthentication" /etc/ssh/sshd_config | awk '{print $2}' | tail -1)
  PASSWORD_AUTH="${PASSWORD_AUTH:-yes}"
  if [[ "$PASSWORD_AUTH" == "yes" ]]; then
    add_finding "KISA-SVR-002" "SSH 비밀번호 인증 제한" "계정관리" "medium" \
      "SSH 비밀번호 인증 허용" "PasswordAuthentication이 ${PASSWORD_AUTH}로 설정되어 있습니다." \
      "공개키 인증 사용을 위해 PasswordAuthentication no로 설정" \
      "PasswordAuthentication ${PASSWORD_AUTH}" "non_compliant"
  else
    add_finding "KISA-SVR-002" "SSH 비밀번호 인증 제한" "계정관리" "low" \
      "SSH 공개키 인증 사용" "공개키 기반 SSH 인증이 활성화되어 있습니다." \
      "현재 설정을 유지하세요." \
      "PasswordAuthentication ${PASSWORD_AUTH}" "compliant"
  fi
fi

# =============================================================================
# KISA-SVR-003: SSH Protocol 2 사용
# =============================================================================
echo "[3/30] KISA-SVR-003 SSH 프로토콜 버전..."
if [[ -f /etc/ssh/sshd_config ]]; then
  PROTOCOL=$(grep -i "^[[:space:]]*Protocol" /etc/ssh/sshd_config | awk '{print $2}' | tail -1)
  # OpenSSH 7.4+ 는 Protocol 2 전용
  OPENSSH_VER=$(sshd -V 2>&1 | head -1 | grep -oE 'OpenSSH_[0-9]+\.[0-9]+' | head -1)
  if [[ -n "$PROTOCOL" && "$PROTOCOL" == "1" ]]; then
    add_finding "KISA-SVR-003" "SSH 프로토콜 버전 2 사용" "네트워크보안" "critical" \
      "SSH Protocol 1 사용" "구형 SSHv1 프로토콜이 허용되어 MITM 공격에 취약합니다." \
      "Protocol 2만 사용하도록 설정" "Protocol ${PROTOCOL}" "non_compliant"
  else
    add_finding "KISA-SVR-003" "SSH 프로토콜 버전 2 사용" "네트워크보안" "low" \
      "SSH 프로토콜 2 사용" "OpenSSH ${OPENSSH_VER} - Protocol 2 전용" \
      "현재 설정을 유지하세요." "Protocol 2 (default)" "compliant"
  fi
fi

# =============================================================================
# KISA-SVR-004: SSH Empty 패스워드 금지
# =============================================================================
echo "[4/30] KISA-SVR-004 SSH 빈 패스워드 로그인 금지..."
if [[ -f /etc/ssh/sshd_config ]]; then
  PERMIT_EMPTY=$(grep -i "^[[:space:]]*PermitEmptyPasswords" /etc/ssh/sshd_config | awk '{print $2}' | tail -1)
  PERMIT_EMPTY="${PERMIT_EMPTY:-no}"
  if [[ "$PERMIT_EMPTY" == "yes" ]]; then
    add_finding "KISA-SVR-004" "SSH 빈 패스워드 로그인 금지" "계정관리" "critical" \
      "SSH 빈 패스워드 허용" "PermitEmptyPasswords가 yes로 설정되어 있습니다." \
      "PermitEmptyPasswords no 설정" "PermitEmptyPasswords ${PERMIT_EMPTY}" "non_compliant"
  else
    add_finding "KISA-SVR-004" "SSH 빈 패스워드 로그인 금지" "계정관리" "low" \
      "SSH 빈 패스워드 차단" "빈 패스워드 로그인이 차단되어 있습니다." \
      "현재 설정을 유지하세요." "PermitEmptyPasswords ${PERMIT_EMPTY}" "compliant"
  fi
fi

# =============================================================================
# KISA-SVR-005: 비밀번호 최소 길이 (8자 이상)
# =============================================================================
echo "[5/30] KISA-SVR-005 비밀번호 최소 길이..."
PASS_MIN_LEN=0
if [[ -f /etc/login.defs ]]; then
  PASS_MIN_LEN=$(grep "^PASS_MIN_LEN" /etc/login.defs | awk '{print $2}' 2>/dev/null || echo 0)
fi
# PAM pwquality 확인
PWQUALITY_MINLEN=0
if [[ -f /etc/security/pwquality.conf ]]; then
  PWQUALITY_MINLEN=$(grep -i "^[[:space:]]*minlen" /etc/security/pwquality.conf | awk -F'=' '{print $2}' | tr -d ' ' | tail -1)
fi
EFFECTIVE_MIN=$((PASS_MIN_LEN > PWQUALITY_MINLEN ? PASS_MIN_LEN : PWQUALITY_MINLEN))
if [[ "$EFFECTIVE_MIN" -lt 8 ]]; then
  add_finding "KISA-SVR-005" "비밀번호 최소 길이 8자 이상" "계정관리" "high" \
    "비밀번호 최소 길이 부족" "현재 설정: ${EFFECTIVE_MIN}자 (login.defs=${PASS_MIN_LEN}, pwquality=${PWQUALITY_MINLEN})" \
    "PASS_MIN_LEN 8 이상, pam_pwquality.so minlen=8 설정" \
    "PASS_MIN_LEN=${PASS_MIN_LEN}, minlen=${PWQUALITY_MINLEN}" "non_compliant"
else
  add_finding "KISA-SVR-005" "비밀번호 최소 길이 8자 이상" "계정관리" "low" \
    "비밀번호 최소 길이 적합" "최소 길이: ${EFFECTIVE_MIN}자" \
    "현재 설정을 유지하세요." "minlen=${EFFECTIVE_MIN}" "compliant"
fi

# =============================================================================
# KISA-SVR-006: 비밀번호 최대 사용 기간 (90일 이하)
# =============================================================================
echo "[6/30] KISA-SVR-006 비밀번호 최대 사용 기간..."
if [[ -f /etc/login.defs ]]; then
  PASS_MAX_DAYS=$(grep "^PASS_MAX_DAYS" /etc/login.defs | awk '{print $2}' 2>/dev/null)
  PASS_MAX_DAYS="${PASS_MAX_DAYS:-99999}"
  if [[ "$PASS_MAX_DAYS" -gt 90 ]]; then
    add_finding "KISA-SVR-006" "비밀번호 최대 사용 기간 90일 이하" "계정관리" "high" \
      "비밀번호 최대 사용기간 초과" "현재 설정: ${PASS_MAX_DAYS}일 (권장: 90일 이하)" \
      "PASS_MAX_DAYS를 90 이하로 설정" "PASS_MAX_DAYS=${PASS_MAX_DAYS}" "non_compliant"
  else
    add_finding "KISA-SVR-006" "비밀번호 최대 사용 기간 90일 이하" "계정관리" "low" \
      "비밀번호 최대 사용기간 적합" "현재 설정: ${PASS_MAX_DAYS}일" \
      "현재 설정을 유지하세요." "PASS_MAX_DAYS=${PASS_MAX_DAYS}" "compliant"
  fi
fi

# =============================================================================
# KISA-SVR-007: 비밀번호 최소 사용 기간
# =============================================================================
echo "[7/30] KISA-SVR-007 비밀번호 최소 사용 기간..."
if [[ -f /etc/login.defs ]]; then
  PASS_MIN_DAYS=$(grep "^PASS_MIN_DAYS" /etc/login.defs | awk '{print $2}' 2>/dev/null)
  PASS_MIN_DAYS="${PASS_MIN_DAYS:-0}"
  if [[ "$PASS_MIN_DAYS" -lt 1 ]]; then
    add_finding "KISA-SVR-007" "비밀번호 최소 사용 기간" "계정관리" "medium" \
      "비밀번호 즉시 재사용 가능" "PASS_MIN_DAYS=${PASS_MIN_DAYS} - 즉시 변경 가능" \
      "PASS_MIN_DAYS를 1 이상으로 설정" "PASS_MIN_DAYS=${PASS_MIN_DAYS}" "non_compliant"
  else
    add_finding "KISA-SVR-007" "비밀번호 최소 사용 기간" "계정관리" "low" \
      "비밀번호 최소 사용기간 적합" "현재 설정: ${PASS_MIN_DAYS}일" \
      "현재 설정을 유지하세요." "PASS_MIN_DAYS=${PASS_MIN_DAYS}" "compliant"
  fi
fi

# =============================================================================
# KISA-SVR-008: /etc/passwd 파일 권한 (644 이하)
# =============================================================================
echo "[8/30] KISA-SVR-008 /etc/passwd 권한..."
if [[ -f /etc/passwd ]]; then
  PASSWD_PERM=$(stat -c %a /etc/passwd 2>/dev/null)
  if [[ "$PASSWD_PERM" != "644" && "$PASSWD_PERM" != "664" ]]; then
    add_finding "KISA-SVR-008" "/etc/passwd 파일 권한" "파일관리" "high" \
      "/etc/passwd 파일 권한 취약" "현재 권한: ${PASSWD_PERM} (권장: 644)" \
      "chmod 644 /etc/passwd" "perm=${PASSWD_PERM}" "non_compliant"
  else
    add_finding "KISA-SVR-008" "/etc/passwd 파일 권한" "파일관리" "low" \
      "/etc/passwd 파일 권한 적합" "권한: ${PASSWD_PERM}" \
      "현재 설정을 유지하세요." "perm=${PASSWD_PERM}" "compliant"
  fi
fi

# =============================================================================
# KISA-SVR-009: /etc/shadow 파일 권한 (640 이하, root만)
# =============================================================================
echo "[9/30] KISA-SVR-009 /etc/shadow 권한..."
if [[ -f /etc/shadow ]]; then
  SHADOW_PERM=$(stat -c %a /etc/shadow 2>/dev/null)
  SHADOW_OWNER=$(stat -c %U /etc/shadow 2>/dev/null)
  SHADOW_GROUP=$(stat -c %G /etc/shadow 2>/dev/null)
  if [[ "$SHADOW_PERM" != "640" && "$SHADOW_PERM" != "600" && "$SHADOW_PERM" != "000" ]] || [[ "$SHADOW_OWNER" != "root" ]]; then
    add_finding "KISA-SVR-009" "/etc/shadow 파일 권한" "파일관리" "critical" \
      "/etc/shadow 권한 취약" "권한: ${SHADOW_PERM}, 소유자: ${SHADOW_OWNER}:${SHADOW_GROUP} (권장: 640 root:root)" \
      "chown root:root /etc/shadow && chmod 640 /etc/shadow" \
      "perm=${SHADOW_PERM} owner=${SHADOW_OWNER}" "non_compliant"
  else
    add_finding "KISA-SVR-009" "/etc/shadow 파일 권한" "파일관리" "low" \
      "/etc/shadow 파일 권한 적합" "권한: ${SHADOW_PERM}, 소유자: ${SHADOW_OWNER}" \
      "현재 설정을 유지하세요." "perm=${SHADOW_PERM}" "compliant"
  fi
fi

# =============================================================================
# KISA-SVR-010: /etc/group 파일 권한
# =============================================================================
echo "[10/30] KISA-SVR-010 /etc/group 권한..."
if [[ -f /etc/group ]]; then
  GROUP_PERM=$(stat -c %a /etc/group 2>/dev/null)
  if [[ "$GROUP_PERM" != "644" && "$GROUP_PERM" != "664" ]]; then
    add_finding "KISA-SVR-010" "/etc/group 파일 권한" "파일관리" "medium" \
      "/etc/group 파일 권한 취약" "현재 권한: ${GROUP_PERM}" \
      "chmod 644 /etc/group" "perm=${GROUP_PERM}" "non_compliant"
  else
    add_finding "KISA-SVR-010" "/etc/group 파일 권한" "파일관리" "low" \
      "/etc/group 파일 권한 적합" "권한: ${GROUP_PERM}" \
      "현재 설정을 유지하세요." "perm=${GROUP_PERM}" "compliant"
  fi
fi

# =============================================================================
# KISA-SVR-011: 방화벽 활성화 (ufw / firewalld / iptables)
# =============================================================================
echo "[11/30] KISA-SVR-011 방화벽 활성화..."
FW_STATUS="inactive"
FW_TYPE="none"
if command -v ufw >/dev/null 2>&1; then
  FW_TYPE="ufw"
  UFW_OUT=$(ufw status 2>/dev/null | head -1)
  [[ "$UFW_OUT" =~ ^[Ss]tatus:[[:space:]]*active ]] && FW_STATUS="active"
elif command -v firewall-cmd >/dev/null 2>&1; then
  FW_TYPE="firewalld"
  [[ "$(firewall-cmd --state 2>/dev/null)" == "running" ]] && FW_STATUS="active"
elif command -v iptables >/dev/null 2>&1; then
  FW_TYPE="iptables"
  IPT_RULES=$(iptables -L -n 2>/dev/null | wc -l)
  [[ "$IPT_RULES" -gt 8 ]] && FW_STATUS="active"
fi
if [[ "$FW_STATUS" != "active" ]]; then
  add_finding "KISA-SVR-011" "방화벽 활성화" "네트워크보안" "high" \
    "방화벽 비활성화" "${FW_TYPE}이(가) 비활성화되어 있습니다." \
    "ufw enable 또는 systemctl enable --now firewalld" \
    "type=${FW_TYPE}, status=${FW_STATUS}" "non_compliant"
else
  add_finding "KISA-SVR-011" "방화벽 활성화" "네트워크보안" "low" \
    "방화벽 활성화" "${FW_TYPE} 동작 중" \
    "현재 설정을 유지하세요." "type=${FW_TYPE}" "compliant"
fi

# =============================================================================
# KISA-SVR-012: ASLR (Address Space Layout Randomization) 활성화
# =============================================================================
echo "[12/30] KISA-SVR-012 ASLR 활성화..."
if [[ -f /proc/sys/kernel/randomize_va_space ]]; then
  ASLR=$(cat /proc/sys/kernel/randomize_va_space)
  if [[ "$ASLR" -lt 2 ]]; then
    add_finding "KISA-SVR-012" "ASLR 활성화" "시스템보안" "high" \
      "ASLR 비활성화 또는 부분 활성화" "ASLR=${ASLR} (권장: 2)" \
      "sysctl -w kernel.randomize_va_space=2 및 /etc/sysctl.d/ 에 영구 설정" \
      "randomize_va_space=${ASLR}" "non_compliant"
  else
    add_finding "KISA-SVR-012" "ASLR 활성화" "시스템보안" "low" \
      "ASLR 활성화" "ASLR=${ASLR}" \
      "현재 설정을 유지하세요." "randomize_va_space=${ASLR}" "compliant"
  fi
fi

# =============================================================================
# KISA-SVR-013: SYN Flood 보호 (tcp_syncookies)
# =============================================================================
echo "[13/30] KISA-SVR-013 SYN Flood 보호..."
SYN=$(cat /proc/sys/net/ipv4/tcp_syncookies 2>/dev/null)
if [[ "$SYN" != "1" ]]; then
  add_finding "KISA-SVR-013" "SYN Flood 보호" "네트워크보안" "high" \
    "SYN 쿠키 비활성화" "SYN Flood 공격에 취약합니다." \
    "sysctl -w net.ipv4.tcp_syncookies=1" "tcp_syncookies=${SYN}" "non_compliant"
else
  add_finding "KISA-SVR-013" "SYN Flood 보호" "네트워크보안" "low" \
    "SYN 쿠키 활성화" "SYN Flood 보호 동작 중" \
    "현재 설정을 유지하세요." "tcp_syncookies=${SYN}" "compliant"
fi

# =============================================================================
# KISA-SVR-014: IP 포워딩 비활성화 (서버는 라우터가 아님)
# =============================================================================
echo "[14/30] KISA-SVR-014 IP 포워딩 비활성화..."
IP_FWD=$(cat /proc/sys/net/ipv4/ip_forward 2>/dev/null)
if [[ "$IP_FWD" == "1" ]]; then
  add_finding "KISA-SVR-014" "IP 포워딩 비활성화" "네트워크보안" "high" \
    "IP 포워딩 활성화" "서버에서 IP 포워딩이 활성화되어 있습니다 (라우터 전용)." \
    "sysctl -w net.ipv4.ip_forward=0" "ip_forward=${IP_FWD}" "non_compliant"
else
  add_finding "KISA-SVR-014" "IP 포워딩 비활성화" "네트워크보안" "low" \
    "IP 포워딩 비활성화" "ip_forward=${IP_FWD}" \
    "현재 설정을 유지하세요." "ip_forward=${IP_FWD}" "compliant"
fi

# =============================================================================
# KISA-SVR-015: ICMP Redirect 비활성화
# =============================================================================
echo "[15/30] KISA-SVR-015 ICMP Redirect 비활성화..."
ICMP_ACC=$(cat /proc/sys/net/ipv4/conf/all/accept_redirects 2>/dev/null)
ICMP_SND=$(cat /proc/sys/net/ipv4/conf/all/send_redirects 2>/dev/null)
if [[ "$ICMP_ACC" == "1" || "$ICMP_SND" == "1" ]]; then
  add_finding "KISA-SVR-015" "ICMP Redirect 비활성화" "네트워크보안" "medium" \
    "ICMP 리디렉션 허용" "accept=${ICMP_ACC}, send=${ICMP_SND}" \
    "sysctl -w net.ipv4.conf.all.accept_redirects=0 && send_redirects=0" \
    "accept=${ICMP_ACC}, send=${ICMP_SND}" "non_compliant"
else
  add_finding "KISA-SVR-015" "ICMP Redirect 비활성화" "네트워크보안" "low" \
    "ICMP 리디렉션 차단" "accept=${ICMP_ACC}, send=${ICMP_SND}" \
    "현재 설정을 유지하세요." "accept=${ICMP_ACC}" "compliant"
fi

# =============================================================================
# KISA-SVR-016: 로그 관리 (syslog/rsyslog/journald)
# =============================================================================
echo "[16/30] KISA-SVR-016 로그 수집 데몬..."
LOG_DAEMON="none"
for d in rsyslog syslog-ng systemd-journald; do
  if systemctl is-active --quiet "$d" 2>/dev/null || pgrep -x "$d" >/dev/null 2>&1; then
    LOG_DAEMON="$d"; break
  fi
done
if [[ "$LOG_DAEMON" == "none" ]]; then
  add_finding "KISA-SVR-016" "로그 수집 데몬 동작" "로그관리" "high" \
    "로그 수집 데몬 미동작" "rsyslog, syslog-ng, journald 모두 비활성" \
    "systemctl enable --now rsyslog 또는 journald 확인" "daemon=none" "non_compliant"
else
  add_finding "KISA-SVR-016" "로그 수집 데몬 동작" "로그관리" "low" \
    "로그 수집 데몬 동작 중" "${LOG_DAEMON}" \
    "현재 설정을 유지하세요." "daemon=${LOG_DAEMON}" "compliant"
fi

# =============================================================================
# KISA-SVR-017: cron/at 권한 제한
# =============================================================================
echo "[17/30] KISA-SVR-017 cron 권한 제한..."
CRON_OK=1
for f in /etc/cron.allow /etc/at.allow; do
  if [[ -f "$f" ]]; then
    PERM=$(stat -c %a "$f" 2>/dev/null)
    [[ "$PERM" -gt 640 ]] && CRON_OK=0
  else
    CRON_OK=0
  fi
done
if [[ "$CRON_OK" -eq 0 ]]; then
  add_finding "KISA-SVR-017" "cron/at 권한 제한" "계정관리" "medium" \
    "cron/at 접근통제 미흡" "cron.allow 또는 at.allow 파일이 없거나 권한이 느슨합니다." \
    "/etc/cron.allow, /etc/at.allow 파일을 root만 쓰기 가능하도록 생성" \
    "cron.allow=$(ls -l /etc/cron.allow 2>/dev/null | awk '{print $1}')" "non_compliant"
else
  add_finding "KISA-SVR-017" "cron/at 권한 제한" "계정관리" "low" \
    "cron/at 접근통제 양호" "cron.allow, at.allow 존재" \
    "현재 설정을 유지하세요." "ok" "compliant"
fi

# =============================================================================
# KISA-SVR-018: 불필요한 서비스 비활성화
# =============================================================================
echo "[18/30] KISA-SVR-018 불필요한 서비스..."
ACTIVE_SERVICES=$(systemctl list-units --type=service --state=running --no-pager --no-legend 2>/dev/null | wc -l)
if [[ "$ACTIVE_SERVICES" -gt 40 ]]; then
  add_finding "KISA-SVR-018" "불필요한 서비스 비활성화" "시스템보안" "medium" \
    "과다 서비스 실행" "실행 중 서비스: ${ACTIVE_SERVICES}개 (권장: 40개 이하)" \
    "사용하지 않는 서비스를 systemctl disable --now로 비활성화" \
    "running=${ACTIVE_SERVICES}" "non_compliant"
else
  add_finding "KISA-SVR-018" "불필요한 서비스 비활성화" "시스템보안" "low" \
    "적정 서비스 수" "실행 중: ${ACTIVE_SERVICES}개" \
    "현재 설정을 유지하세요." "running=${ACTIVE_SERVICES}" "compliant"
fi

# =============================================================================
# KISA-SVR-019: USB Storage 비활성화
# =============================================================================
echo "[19/30] KISA-SVR-019 USB Storage 비활성화..."
USB_DISABLED=1
if lsmod 2>/dev/null | grep -q "usb_storage"; then
  USB_DISABLED=0
  BLACKLIST_FILE="/etc/modprobe.d/disable-usb-storage.conf"
  [[ -f "$BLACKLIST_FILE" ]] && grep -q "install usb_storage /bin/true" "$BLACKLIST_FILE" && USB_DISABLED=1
fi
if [[ "$USB_DISABLED" -eq 0 ]]; then
  add_finding "KISA-SVR-019" "USB Storage 비활성화" "시스템보안" "medium" \
    "USB Storage 모듈 로드됨" "usb_storage가 로드되어 있습니다." \
    "echo 'install usb_storage /bin/true' > /etc/modprobe.d/disable-usb-storage.conf" \
    "lsmod | grep usb_storage" "non_compliant"
else
  add_finding "KISA-SVR-019" "USB Storage 비활성화" "시스템보안" "low" \
    "USB Storage 비활성화" "모듈 차단 또는 미로드" \
    "현재 설정을 유지하세요." "ok" "compliant"
fi

# =============================================================================
# KISA-SVR-020: NTP 동기화
# =============================================================================
echo "[20/30] KISA-SVR-020 NTP 동기화..."
NTP_ACTIVE=0
for svc in systemd-timesyncd chrony ntpd; do
  if systemctl is-active --quiet "$svc" 2>/dev/null; then
    NTP_ACTIVE=1; NTP_SVC="$svc"; break
  fi
done
if [[ "$NTP_ACTIVE" -eq 0 ]]; then
  add_finding "KISA-SVR-020" "NTP 시간 동기화" "시스템보안" "medium" \
    "NTP 미동작" "systemd-timesyncd, chrony, ntpd 모두 비활성" \
    "systemctl enable --now systemd-timesyncd 또는 chronyd" "ntp=none" "non_compliant"
else
  add_finding "KISA-SVR-020" "NTP 시간 동기화" "시스템보안" "low" \
    "NTP 동작 중" "${NTP_SVC}" \
    "현재 설정을 유지하세요." "svc=${NTP_SVC}" "compliant"
fi

# =============================================================================
# KISA-SVR-021: 핵심 바이너리 무결성 (AIDE/Tripwire)
# =============================================================================
echo "[21/30] KISA-SVR-021 파일 무결성 검사 도구..."
FIM="none"
for t in aide tripwire; do
  if command -v "$t" >/dev/null 2>&1; then FIM="$t"; break; fi
done
if [[ "$FIM" == "none" ]]; then
  add_finding "KISA-SVR-021" "파일 무결성 검사 도구" "파일관리" "high" \
    "FIM 도구 미설치" "AIDE, Tripwire 미설치" \
    "apt install aide 또는 yum install aide 후 초기 DB 생성" "fim=none" "non_compliant"
else
  add_finding "KISA-SVR-021" "파일 무결성 검사 도구" "파일관리" "low" \
    "FIM 도구 설치됨" "${FIM}" \
    "정기적으로 aide --check 또는 tripwire --check 실행" "fim=${FIM}" "compliant"
fi

# =============================================================================
# KISA-SVR-022: SUID/SGID 파일 감사
# =============================================================================
echo "[22/30] KISA-SVR-022 SUID/SGID 파일 감사..."
SUID_COUNT=$(find /usr /bin /sbin -xdev -perm -4000 -type f 2>/dev/null | wc -l)
SGID_COUNT=$(find /usr /bin /sbin -xdev -perm -2000 -type f 2>/dev/null | wc -l)
if [[ "$SUID_COUNT" -gt 30 ]]; then
  add_finding "KISA-SVR-022" "SUID/SGID 파일 감사" "파일관리" "medium" \
    "SUID 파일 과다" "SUID=${SUID_COUNT}개, SGID=${SGID_COUNT}개 (권장: 30개 이하)" \
    "불필요한 SUID/SGID 비트를 chmod -s로 제거" \
    "suid=${SUID_COUNT}, sgid=${SGID_COUNT}" "non_compliant"
else
  add_finding "KISA-SVR-022" "SUID/SGID 파일 감사" "파일관리" "low" \
    "SUID/SGID 적정" "SUID=${SUID_COUNT}개, SGID=${SGID_COUNT}개" \
    "정기적으로 find / -perm -4000 감사" "suid=${SUID_COUNT}" "compliant"
fi

# =============================================================================
# KISA-SVR-023: World-writable 파일 감사
# =============================================================================
echo "[23/30] KISA-SVR-023 World-writable 파일..."
WW_COUNT=$(find /etc /usr /bin /sbin -xdev -perm -0002 -type f 2>/dev/null | wc -l)
if [[ "$WW_COUNT" -gt 0 ]]; then
  add_finding "KISA-SVR-023" "World-writable 파일 제한" "파일관리" "high" \
    "World-writable 파일 존재" "${WW_COUNT}개 발견" \
    "chmod o-w [file]로 쓰기 권한 제거" "count=${WW_COUNT}" "non_compliant"
else
  add_finding "KISA-SVR-023" "World-writable 파일 제한" "파일관리" "low" \
    "World-writable 파일 없음" "0개" \
    "정기적으로 find / -perm -0002 감사" "count=0" "compliant"
fi

# =============================================================================
# KISA-SVR-024: root 계정 UID 0 중복 검사
# =============================================================================
echo "[24/30] KISA-SVR-024 root UID 중복 검사..."
ROOT_DUPES=$(awk -F: '($3 == 0) {print $1}' /etc/passwd | grep -v '^root$' | wc -l)
if [[ "$ROOT_DUPES" -gt 0 ]]; then
  DUP_LIST=$(awk -F: '($3 == 0) {print $1}' /etc/passwd | grep -v '^root$' | tr '\n' ',')
  add_finding "KISA-SVR-024" "root UID 0 중복 금지" "계정관리" "critical" \
    "UID 0 중복 계정" "root 외 UID 0: ${DUP_LIST}" \
    "해당 계정의 UID를 변경하거나 비활성화" "duplicates=${DUP_LIST}" "non_compliant"
else
  add_finding "KISA-SVR-024" "root UID 0 중복 금지" "계정관리" "low" \
    "root UID 단일" "root만 UID 0 보유" \
    "현재 설정을 유지하세요." "ok" "compliant"
fi

# =============================================================================
# KISA-SVR-025: 패치 관리 (업데이트 가능 패키지 수)
# =============================================================================
echo "[25/30] KISA-SVR-025 보안 패치 적용..."
SEC_UPDATES=0
SECURITY_UPDATES=0
if [[ "${OS_FAMILY}" == "debian" ]]; then
  apt-get update -qq >/dev/null 2>&1 || true
  UPD_COUNT=$(apt list --upgradable 2>/dev/null | grep -c "upgradable" || true)
  UPD_COUNT="${UPD_COUNT:-0}"
  # 보안 업데이트 카운트 (apt list --upgradable 출력에서 security 식별)
  SECURITY_UPDATES=$(apt list --upgradable 2>/dev/null | grep -ciE "security" || echo 0)
elif [[ "${OS_FAMILY}" == "rhel" ]]; then
  UPD_COUNT=$(yum check-update -q 2>/dev/null | grep -cE "^[a-zA-Z]" || echo 0)
  UPD_COUNT="${UPD_COUNT:-0}"
  SECURITY_UPDATES=$(yum updateinfo list security 2>/dev/null | grep -cE "^[a-zA-Z]" || echo 0)
fi
if [[ "$SECURITY_UPDATES" -gt 10 ]]; then
  add_finding "KISA-SVR-025" "보안 패치 적용" "패치관리" "high" \
    "보안 업데이트 다수 미적용" "보안 업데이트 ${SECURITY_UPDATES}건 (전체 ${UPD_COUNT}건)" \
    "보안 패치를 즉시 적용 (apt/yum upgrade --security)" \
    "security=${SECURITY_UPDATES}" "non_compliant"
elif [[ "$UPD_COUNT" -gt 50 ]]; then
  add_finding "KISA-SVR-025" "보안 패치 적용" "패치관리" "medium" \
    "일반 업데이트 다수 미적용" "${UPD_COUNT}건" \
    "정기적으로 apt/yum update 실행" "updates=${UPD_COUNT}" "non_compliant"
else
  add_finding "KISA-SVR-025" "보안 패치 적용" "패치관리" "low" \
    "패치 상태 양호" "업데이트 ${UPD_COUNT}건, 보안 ${SECURITY_UPDATES}건" \
    "현재 설정을 유지하세요." "updates=${UPD_COUNT}" "compliant"
fi

# =============================================================================
# KISA-SVR-026: 핵심 프로세스 무결성
# =============================================================================
echo "[26/30] KISA-SVR-026 핵심 프로세스 동작..."
MISSING_PROCS=""
for proc in systemd sshd crond; do
  if ! pgrep -x "$proc" >/dev/null 2>&1; then
    MISSING_PROCS="${MISSING_PROCS}${proc} "
  fi
done
if [[ -n "$MISSING_PROCS" ]]; then
  add_finding "KISA-SVR-026" "핵심 프로세스 동작" "시스템보안" "high" \
    "핵심 프로세스 미동작" "누락: ${MISSING_PROCS}" \
    "누락 프로세스 systemctl status 확인 후 시작" "missing=${MISSING_PROCS}" "non_compliant"
else
  add_finding "KISA-SVR-026" "핵심 프로세스 동작" "시스템보안" "low" \
    "핵심 프로세스 정상" "systemd, sshd, crond 모두 동작" \
    "현재 설정을 유지하세요." "ok" "compliant"
fi

# =============================================================================
# KISA-SVR-027: NFS/SMB 서비스 비활성화 (불필요 시)
# =============================================================================
echo "[27/30] KISA-SVR-027 NFS/SMB 비활성화..."
NFS_ACTIVE=0
for svc in nfs-server smbd nfs; do
  systemctl is-active --quiet "$svc" 2>/dev/null && NFS_ACTIVE=1
done
if [[ "$NFS_ACTIVE" -eq 1 ]]; then
  add_finding "KISA-SVR-027" "불필요한 NFS/SMB 비활성화" "네트워크보안" "medium" \
    "파일 공유 서비스 동작 중" "NFS 또는 SMB 데몬 실행 중" \
    "필요 없으면 systemctl disable --now nfs-server smbd" "nfs_smb=active" "non_compliant"
else
  add_finding "KISA-SVR-027" "불필요한 NFS/SMB 비활성화" "네트워크보안" "low" \
    "NFS/SMB 비활성화" "파일 공유 데몬 미동작" \
    "현재 설정을 유지하세요." "nfs_smb=inactive" "compliant"
fi

# =============================================================================
# KISA-SVR-028: SNMP 커뮤니티 스트링 기본값 변경
# =============================================================================
echo "[28/30] KISA-SVR-028 SNMP 기본 커뮤니티..."
SNMP_BAD=0
if [[ -f /etc/snmp/snmpd.conf ]]; then
  grep -E "^[[:space:]]*rocommunity[[:space:]]+(public|private)" /etc/snmp/snmpd.conf >/dev/null && SNMP_BAD=1
  grep -E "^[[:space:]]*rwcommunity[[:space:]]+(public|private)" /etc/snmp/snmpd.conf >/dev/null && SNMP_BAD=1
fi
if command -v snmpd >/dev/null 2>&1 && systemctl is-active --quiet snmpd 2>/dev/null && [[ "$SNMP_BAD" -eq 1 ]]; then
  add_finding "KISA-SVR-028" "SNMP 기본 커뮤니티 변경" "계정관리" "high" \
    "SNMP 기본 커뮤니티 사용" "public/private 등 기본값 사용" \
    "/etc/snmp/snmpd.conf에서 rocommunity를 강력한 값으로 변경" \
    "snmpd.conf has default community" "non_compliant"
elif command -v snmpd >/dev/null 2>&1 && systemctl is-active --quiet snmpd 2>/dev/null; then
  add_finding "KISA-SVR-028" "SNMP 기본 커뮤니티 변경" "계정관리" "low" \
    "SNMP 커뮤니티 안전" "기본값 미사용" \
    "현재 설정을 유지하세요." "ok" "compliant"
fi

# =============================================================================
# KISA-SVR-029: Core Dump 비활성화
# =============================================================================
echo "[29/30] KISA-SVR-029 Core Dump 제한..."
CORE_PATTERN=$(cat /proc/sys/kernel/core_pattern 2>/dev/null)
if [[ "$CORE_PATTERN" == "|"* ]] || [[ "$CORE_PATTERN" == *"systemd-coredump"* ]]; then
  add_finding "KISA-SVR-029" "Core Dump 제한" "시스템보안" "low" \
    "Core Dump 활성화 (systemd-coredump)" "패턴: ${CORE_PATTERN}" \
    "필요 시 /etc/security/limits.conf 에 * hard core 0" "core_pattern=${CORE_PATTERN}" "compliant"
else
  add_finding "KISA-SVR-029" "Core Dump 제한" "시스템보안" "low" \
    "Core Dump 표준 처리" "패턴: ${CORE_PATTERN}" \
    "현재 설정을 유지하세요." "core_pattern=${CORE_PATTERN}" "compliant"
fi

# =============================================================================
# KISA-SVR-030: 패스워드 복잡도 (대소문자/숫자/특수문자)
# =============================================================================
echo "[30/30] KISA-SVR-030 패스워드 복잡도..."
PW_COMPLEX=0
if [[ -f /etc/security/pwquality.conf ]]; then
  D_CREDIT=$(grep -i "^[[:space:]]*dcredit" /etc/security/pwquality.conf | awk -F'=' '{print $2}' | tr -d ' ' | tail -1)
  U_CREDIT=$(grep -i "^[[:space:]]*ucredit" /etc/security/pwquality.conf | awk -F'=' '{print $2}' | tr -d ' ' | tail -1)
  L_CREDIT=$(grep -i "^[[:space:]]*lcredit" /etc/security/pwquality.conf | awk -F'=' '{print $2}' | tr -d ' ' | tail -1)
  O_CREDIT=$(grep -i "^[[:space:]]*ocredit" /etc/security/pwquality.conf | awk -F'=' '{print $2}' | tr -d ' ' | tail -1)
  if [[ "${D_CREDIT:-0}" -ge 0 ]] && [[ "${U_CREDIT:-0}" -le 0 ]] && [[ "${L_CREDIT:-0}" -le 0 ]] && [[ "${O_CREDIT:-0}" -le 0 ]]; then
    PW_COMPLEX=1
  fi
fi
if [[ "$PW_COMPLEX" -eq 0 ]]; then
  add_finding "KISA-SVR-030" "패스워드 복잡도" "계정관리" "medium" \
    "패스워드 복잡도 정책 미흡" "dcredit/ucredit/lcredit/ocredit 설정 확인 필요" \
    "/etc/security/pwquality.conf 에 ucredit=-1 lcredit=-1 dcredit=-1 ocredit=-1 설정" \
    "pwquality_complex=incomplete" "non_compliant"
else
  add_finding "KISA-SVR-030" "패스워드 복잡도" "계정관리" "low" \
    "패스워드 복잡도 양호" "대소문자/숫자/특수문자 모두 요구" \
    "현재 설정을 유지하세요." "ok" "compliant"
fi

# =============================================================================
# 결과 집계 + JSON 출력
# =============================================================================
TOTAL=$((CRITICAL + HIGH + MEDIUM + LOW))
if [[ "$TOTAL" -gt 0 ]]; then
  SCORE=$(( (LOW*100 + MEDIUM*75 + HIGH*50 + CRITICAL*25) / TOTAL ))
else
  SCORE=100
fi

OS_FAMILY_ESC=$(printf '%s' "$OS_FAMILY" | jq -Rs .)
OS_PRETTY_ESC=$(printf '%s' "$OS_PRETTY" | jq -Rs .)
SCAN_ID_ESC=$(printf '%s' "$SCAN_ID" | jq -Rs .)
KISA_VERSION_ESC='"주통기평-2023"'

jq -n \
  --arg target "$TARGET" \
  --arg timestamp "$TIMESTAMP" \
  --argjson scanId "$SCAN_ID_ESC" \
  --argjson osFamily "$OS_FAMILY_ESC" \
  --argjson osPretty "$OS_PRETTY_ESC" \
  --argjson kisaVersion "$KISA_VERSION_ESC" \
  --argjson score "$SCORE" \
  --argjson critical "$CRITICAL" \
  --argjson high "$HIGH" \
  --argjson medium "$MEDIUM" \
  --argjson low "$LOW" \
  --argjson findings "$FINDINGS_JSON" \
  '{
    target: $target,
    timestamp: $timestamp,
    scanId: $scanId,
    script: "kisa-server-linux.sh v3.0",
    kisaVersion: $kisaVersion,
    osFamily: $osFamily,
    osPretty: $osPretty,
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

echo ""
echo "✅ KISA Linux Server 진단 완료: ${OUTPUT_FILE}"
echo "📊 점수: ${SCORE}점 | 🔴치명:${CRITICAL} 🟠높음:${HIGH} 🟡보통:${MEDIUM} 🟢낮음:${LOW}"
echo "📁 결과 파일을 SecuAudit 플랫폼에 업로드하세요."
