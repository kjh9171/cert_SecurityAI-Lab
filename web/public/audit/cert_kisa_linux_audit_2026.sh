#!/usr/bin/env bash
# CERT SecurityAI Lab - KISA Linux technical vulnerability audit
# SCRIPT_VERSION: CERT-KISA-2026.1
#
# READ-ONLY: This script only reads system configuration with grep/awk/stat/ps/ss.
# It does not modify files, permissions, services, or packages.
#
# Output: standard JSON on stdout
#   {"meta": {...}, "results": [{code, category, title, severity, status, evidence, remediation}]}
#
# Usage:
#   sudo bash cert_kisa_linux_audit_2026.sh > result.json
#   (sudo is only needed to read /etc/shadow; unreadable items are reported as MANUAL)

set -u
export LC_ALL=C

SCRIPT_VERSION="CERT-KISA-2026.1"
HOSTNAME_VALUE="$(hostname 2>/dev/null || cat /etc/hostname 2>/dev/null || echo unknown)"
IP_VALUE="$(hostname -I 2>/dev/null | awk '{print $1}')"
if [ -z "${IP_VALUE:-}" ]; then
  IP_VALUE="$(ip -4 route get 1.1.1.1 2>/dev/null | awk '{for (i=1;i<=NF;i++) if ($i=="src") {print $(i+1); exit}}')"
fi
if [ -r /etc/os-release ]; then
  # shellcheck disable=SC1091
  OS_VALUE="$(. /etc/os-release; echo "${PRETTY_NAME:-unknown}")"
else
  OS_VALUE="$(uname -sr 2>/dev/null || echo unknown)"
fi
SCANNED_AT="$(date -Iseconds 2>/dev/null || date '+%Y-%m-%dT%H:%M:%S%z')"

FIRST=1

json_escape() {
  awk 'BEGIN { ORS="" }
       {
         gsub(/\\/, "\\\\")
         gsub(/"/, "\\\"")
         gsub(/\t/, "\\t")
         gsub(/\r/, "")
         if (NR > 1) printf "\\n"
         print
       }'
}

# emit <code> <category> <title> <severity> <status> <evidence> <remediation>
emit() {
  local code="$1" category="$2" title="$3" severity="$4" status="$5" evidence="$6" remediation="$7"
  local e_code e_category e_title e_severity e_status e_evidence e_remediation
  e_code="$(printf '%s' "$code" | json_escape)"
  e_category="$(printf '%s' "$category" | json_escape)"
  e_title="$(printf '%s' "$title" | json_escape)"
  e_severity="$(printf '%s' "$severity" | json_escape)"
  e_status="$(printf '%s' "$status" | json_escape)"
  e_evidence="$(printf '%s' "$evidence" | json_escape)"
  e_remediation="$(printf '%s' "$remediation" | json_escape)"
  if [ "$FIRST" -eq 1 ]; then
    FIRST=0
  else
    printf ',\n'
  fi
  printf '    {"code":"%s","category":"%s","title":"%s","severity":"%s","status":"%s","evidence":"%s","remediation":"%s"}' \
    "$e_code" "$e_category" "$e_title" "$e_severity" "$e_status" "$e_evidence" "$e_remediation"
}

have_cmd() {
  command -v "$1" >/dev/null 2>&1
}

readable() {
  [ -f "$1" ] && [ -r "$1" ]
}

# 여러 파일에서 주석/빈 줄을 제외한 설정 라인을 수집한다.
config_lines() {
  local pattern="$1"
  shift
  local file
  for file in "$@"; do
    if readable "$file"; then
      grep -HvE '^[[:space:]]*(#|$)' "$file" 2>/dev/null | grep -Ei "$pattern" 2>/dev/null
    fi
  done
}

cat <<EOF
{
  "meta": {
    "hostname": "$(printf '%s' "$HOSTNAME_VALUE" | json_escape)",
    "ip": "$(printf '%s' "${IP_VALUE:-unknown}" | json_escape)",
    "os": "$(printf '%s' "$OS_VALUE" | json_escape)",
    "scanned_at": "$(printf '%s' "$SCANNED_AT" | json_escape)",
    "script_version": "$SCRIPT_VERSION"
  },
  "results": [
EOF

# ── U-01 root 원격 접속 제한 ─────────────────────────────────────────────────
u01_lines="$(config_lines '^[^:]+:[[:space:]]*PermitRootLogin' /etc/ssh/sshd_config /etc/ssh/sshd_config.d/*.conf 2>/dev/null | head -5)"
if [ -z "$u01_lines" ]; then
  emit "U-01" "계정관리" "root 계정 원격 접속 제한" "CRITICAL" "SAFE" \
    "PermitRootLogin 명시 설정 없음 (OpenSSH 기본값 prohibit-password)" \
    "원격 root 로그인을 금지하려면 sshd_config에 PermitRootLogin no를 설정하고 승인된 변경 절차로 sshd를 재기동하세요."
elif printf '%s' "$u01_lines" | grep -Eqi 'PermitRootLogin[[:space:]]+yes'; then
  emit "U-01" "계정관리" "root 계정 원격 접속 제한" "CRITICAL" "VULNERABLE" \
    "$(printf '%s' "$u01_lines" | cut -c1-1000)" \
    "sshd_config의 PermitRootLogin을 no로 변경하고 승인된 변경 절차로 sshd를 재기동하세요."
elif printf '%s' "$u01_lines" | grep -Eqi 'PermitRootLogin[[:space:]]+prohibit-password'; then
  emit "U-01" "계정관리" "root 계정 원격 접속 제한" "CRITICAL" "MANUAL" \
    "$(printf '%s' "$u01_lines" | cut -c1-1000)" \
    "키 기반 root 접속이 허용됩니다. 운영 정책상 필요 여부를 검토하고 가능하면 no로 설정하세요."
else
  emit "U-01" "계정관리" "root 계정 원격 접속 제한" "CRITICAL" "SAFE" \
    "$(printf '%s' "$u01_lines" | cut -c1-1000)" \
    "현재 root 원격 접속이 제한되어 있습니다. 설정 변경 시 재점검하세요."
fi

# ── U-02 패스워드 복잡성 ────────────────────────────────────────────────────
u02_pwq="$(config_lines '^(minlen|dcredit|ucredit|lcredit|ocredit|minclass)' /etc/security/pwquality.conf /etc/security/pwquality.conf.d/*.conf 2>/dev/null | head -10)"
u02_pam="$(config_lines 'pam_pwquality|pam_cracklib' /etc/pam.d/system-auth /etc/pam.d/password-auth /etc/pam.d/common-password 2>/dev/null | head -5)"
u02_minlen="$(printf '%s\n' "$u02_pwq" | awk -F'[:=]' 'tolower($NF) ~ /^[[:space:]]*[0-9]+[[:space:]]*$/ {gsub(/[^0-9]/,"",$NF); print $NF}' | sort -n | head -1)"
if [ -z "$u02_minlen" ]; then
  u02_minlen="$(printf '%s\n' "$u02_pam" | grep -Eo 'minlen=[0-9]+' | head -1 | cut -d= -f2)"
fi
if [ -z "$u02_pwq$u02_pam" ]; then
  emit "U-02" "계정관리" "패스워드 복잡성 설정" "HIGH" "VULNERABLE" \
    "pwquality/cracklib 설정을 찾지 못했습니다." \
    "pwquality.conf에 minlen=8 이상과 문자·숫자·특수문자 조합 정책을 설정하세요."
elif [ -n "${u02_minlen:-}" ] && [ "$u02_minlen" -ge 8 ]; then
  emit "U-02" "계정관리" "패스워드 복잡성 설정" "HIGH" "SAFE" \
    "minlen=${u02_minlen}; $(printf '%s' "$u02_pwq" | head -5 | cut -c1-300)" \
    "복잡성 정책이 8자 이상으로 설정되어 있습니다. 정기적으로 검토하세요."
else
  emit "U-02" "계정관리" "패스워드 복잡성 설정" "HIGH" "VULNERABLE" \
    "minlen=${u02_minlen:-미설정}; $(printf '%s' "$u02_pwq" | head -5 | cut -c1-300)" \
    "최소 8자 이상, 영문·숫자·특수문자 조합이 되도록 pwquality 정책을 강화하세요."
fi

# ── U-03 계정 잠금 임계값 ───────────────────────────────────────────────────
u03_faillock="$(config_lines '^[[:space:]]*deny[[:space:]]*=' /etc/security/faillock.conf 2>/dev/null | head -3)"
u03_pam="$(config_lines 'pam_faillock|pam_tally2' /etc/pam.d/system-auth /etc/pam.d/password-auth /etc/pam.d/common-auth 2>/dev/null | head -5)"
u03_deny="$(printf '%s\n' "$u03_faillock" | grep -Eo 'deny[[:space:]]*=[[:space:]]*[0-9]+' | grep -Eo '[0-9]+' | head -1)"
if [ -z "$u03_deny" ]; then
  u03_deny="$(printf '%s\n' "$u03_pam" | grep -Eo 'deny=[0-9]+' | head -1 | cut -d= -f2)"
fi
if [ -z "$u03_faillock$u03_pam" ]; then
  emit "U-03" "계정관리" "계정 잠금 임계값 설정" "HIGH" "VULNERABLE" \
    "faillock/pam_tally 설정을 찾지 못했습니다." \
    "5회 이하 실패 시 계정이 잠기도록 pam_faillock과 faillock.conf를 설정하세요."
elif [ -n "${u03_deny:-}" ] && [ "$u03_deny" -le 5 ]; then
  emit "U-03" "계정관리" "계정 잠금 임계값 설정" "HIGH" "SAFE" \
    "deny=${u03_deny}" \
    "잠금 임계값이 5회 이하입니다. 정책 변경 시 재점검하세요."
else
  emit "U-03" "계정관리" "계정 잠금 임계값 설정" "HIGH" "VULNERABLE" \
    "deny=${u03_deny:-미설정}" \
    "deny 값을 5 이하로 설정하세요."
fi

# ── U-04 패스워드 파일 보호 ────────────────────────────────────────────────
if ! readable /etc/shadow; then
  emit "U-04" "계정관리" "패스워드 파일 보호" "HIGH" "MANUAL" \
    "/etc/shadow 읽기 권한 없음 (root로 실행 필요)" \
    "root 권한으로 재실행하여 shadow 사용 여부를 확인하세요."
else
  u04_empty="$(awk -F: '($2==""){print $1}' /etc/shadow 2>/dev/null | head -10 | tr '\n' ' ')"
  u04_passwd_plain="$(awk -F: '($2!="x" && $2!="*" && $2!="!" && $1!=""){print $1}' /etc/passwd 2>/dev/null | head -10 | tr '\n' ' ')"
  if [ -n "$u04_empty$u04_passwd_plain" ]; then
    emit "U-04" "계정관리" "패스워드 파일 보호" "HIGH" "VULNERABLE" \
      "shadow 빈 패스워드: ${u04_empty:-없음} / passwd 비x 계정: ${u04_passwd_plain:-없음}" \
      "빈 패스워드 계정을 제거하고 pwconv로 shadow를 사용하도록 설정하세요."
  else
    emit "U-04" "계정관리" "패스워드 파일 보호" "HIGH" "SAFE" \
      "/etc/shadow 사용 중이며 빈 패스워드 계정이 없습니다." \
      "현재 양호합니다. 계정 추가 시 shadow 사용을 유지하세요."
  fi
fi

# ── U-07 /etc/passwd 권한 ──────────────────────────────────────────────────
u07_stat="$(stat -c '%a %U %G' /etc/passwd 2>/dev/null || echo 'stat-failed')"
u07_mode="$(printf '%s' "$u07_stat" | awk '{print $1}')"
u07_owner="$(printf '%s' "$u07_stat" | awk '{print $2}')"
u07_group="$(printf '%s' "$u07_stat" | awk '{print $3}')"
if [ "$u07_stat" = "stat-failed" ]; then
  emit "U-07" "파일 및 디렉터리 관리" "/etc/passwd 파일 소유자 및 권한 설정" "MEDIUM" "MANUAL" "stat 실행 실패" "수동으로 소유자와 권한을 확인하세요."
elif [ "$u07_owner" = "root" ] && [ "$u07_group" = "root" ] && [ "$u07_mode" -le 644 ] 2>/dev/null; then
  emit "U-07" "파일 및 디렉터리 관리" "/etc/passwd 파일 소유자 및 권한 설정" "MEDIUM" "SAFE" \
    "stat: $u07_stat" "현재 양호합니다."
else
  emit "U-07" "파일 및 디렉터리 관리" "/etc/passwd 파일 소유자 및 권한 설정" "MEDIUM" "VULNERABLE" \
    "stat: $u07_stat (기준: root:root, 644 이하)" \
    "/etc/passwd 소유자를 root:root로, 권한을 644 이하로 설정하세요."
fi

# ── U-08 /etc/shadow 권한 ──────────────────────────────────────────────────
u08_stat="$(stat -c '%a %U %G' /etc/shadow 2>/dev/null || echo 'stat-failed')"
u08_mode="$(printf '%s' "$u08_stat" | awk '{print $1}')"
u08_owner="$(printf '%s' "$u08_stat" | awk '{print $2}')"
u08_group="$(printf '%s' "$u08_stat" | awk '{print $3}')"
if [ "$u08_stat" = "stat-failed" ]; then
  emit "U-08" "파일 및 디렉터리 관리" "/etc/shadow 파일 소유자 및 권한 설정" "HIGH" "MANUAL" "stat 실행 실패" "root 권한으로 수동 확인하세요."
elif [ "$u08_owner" = "root" ] && { [ "$u08_group" = "root" ] || [ "$u08_group" = "shadow" ]; } && [ "$u08_mode" -le 640 ] 2>/dev/null; then
  emit "U-08" "파일 및 디렉터리 관리" "/etc/shadow 파일 소유자 및 권한 설정" "HIGH" "SAFE" \
    "stat: $u08_stat" "현재 양호합니다."
else
  emit "U-08" "파일 및 디렉터리 관리" "/etc/shadow 파일 소유자 및 권한 설정" "HIGH" "VULNERABLE" \
    "stat: $u08_stat (기준: root:root 또는 root:shadow, 640 이하)" \
    "/etc/shadow 소유자를 root로, 권한을 400~640으로 제한하세요."
fi

# ── U-18 접속 IP 및 포트 제한 ──────────────────────────────────────────────
if have_cmd ss; then
  u18_listen="$(ss -lnt 2>/dev/null | awk 'NR>1 && ($4 ~ /^(0\.0\.0\.0|\*|\[::\]):/){print $4}' | sort -u | head -15)"
elif have_cmd netstat; then
  u18_listen="$(netstat -lnt 2>/dev/null | awk 'NR>2 && ($4 ~ /^(0\.0\.0\.0|\*|\[::\]):/){print $4}' | sort -u | head -15)"
else
  u18_listen=""
fi
u18_firewall="inactive"
if have_cmd ufw && ufw status 2>/dev/null | grep -qi '^Status: active'; then u18_firewall="ufw active";
elif have_cmd firewall-cmd && firewall-cmd --state 2>/dev/null | grep -qi running; then u18_firewall="firewalld running";
elif have_cmd iptables && [ "$(iptables -S 2>/dev/null | wc -l)" -gt 1 ]; then u18_firewall="iptables rules present";
fi
u18_sensitive="$(printf '%s\n' "$u18_listen" | grep -E ':(21|22|23|25|110|135|139|143|445|1433|1521|3306|3389|5432|5900|6379|9200|27017)$' | head -10 | tr '\n' ' ')"
if [ -n "$u18_sensitive" ] && [ "$u18_firewall" = "inactive" ]; then
  emit "U-18" "서비스관리" "접속 IP 및 포트 제한" "HIGH" "VULNERABLE" \
    "전체 인터페이스 리스너: ${u18_sensitive} (방화벽: inactive)" \
    "허용 IP 대역만 접근하도록 방화벽 정책을 수립하고 불필요 포트를 차단하세요."
elif [ -n "$u18_sensitive" ]; then
  emit "U-18" "서비스관리" "접속 IP 및 포트 제한" "HIGH" "MANUAL" \
    "전체 인터페이스 리스너: ${u18_sensitive} (방화벽: ${u18_firewall})" \
    "방화벽이 동작 중이나 허용 대역과 포트 정책을 수동으로 검토하세요."
else
  emit "U-18" "서비스관리" "접속 IP 및 포트 제한" "HIGH" "SAFE" \
    "민감 포트 전체 인터페이스 노출 없음 (방화벽: ${u18_firewall})" \
    "현재 양호합니다. 신규 서비스 오픈 시 정책을 확인하세요."
fi

# ── U-20 Anonymous FTP 비활성화 ────────────────────────────────────────────
u20_anon="$(config_lines '^[[:space:]]*anonymous_enable|^[[:space:]]*Anonymous' /etc/vsftpd.conf /etc/vsftpd/vsftpd.conf /etc/proftpd/proftpd.conf 2>/dev/null | head -5)"
if [ -z "$u20_anon" ]; then
  emit "U-20" "서비스관리" "Anonymous FTP 비활성화" "HIGH" "SAFE" \
    "FTP 설정 파일이 없거나 anonymous 설정이 없습니다." \
    "FTP를 사용하지 않는다면 서비스를 제거·비활성화 상태로 유지하세요."
elif printf '%s' "$u20_anon" | grep -Eqi 'anonymous_enable[[:space:]]*=[[:space:]]*YES|Anonymous[[:space:]]+On'; then
  emit "U-20" "서비스관리" "Anonymous FTP 비활성화" "HIGH" "VULNERABLE" \
    "$(printf '%s' "$u20_anon" | cut -c1-500)" \
    "anonymous_enable=NO로 설정하고 익명 계정 접근을 제거하세요."
else
  emit "U-20" "서비스관리" "Anonymous FTP 비활성화" "HIGH" "SAFE" \
    "$(printf '%s' "$u20_anon" | cut -c1-500)" \
    "익명 접속이 비활성화되어 있습니다."
fi

# ── U-44 root 이외 UID 0 금지 ─────────────────────────────────────────────
u44_zero="$(awk -F: '($3==0){print $1}' /etc/passwd 2>/dev/null | sort -u | tr '\n' ' ')"
u44_count="$(printf '%s' "$u44_zero" | wc -w | tr -d ' ')"
if [ "$u44_count" -le 1 ] && [ "$u44_zero" = "root " ]; then
  emit "U-44" "계정관리" "root 이외 UID 0 금지" "CRITICAL" "SAFE" \
    "UID 0 계정: ${u44_zero}" \
    "현재 root만 UID 0입니다."
else
  emit "U-44" "계정관리" "root 이외 UID 0 금지" "CRITICAL" "VULNERABLE" \
    "UID 0 계정: ${u44_zero:-없음}" \
    "root 외 UID 0 계정의 UID를 변경하거나 계정을 제거하세요."
fi

# ── U-60 SSH 원격 접속 허용 ───────────────────────────────────────────────
u60_ssh="inactive"; u60_telnet="inactive"; u60_r="inactive"
if have_cmd ss; then
  ss -lnt 2>/dev/null | grep -qE ':(22)[[:space:]]' && u60_ssh="listening"
  ss -lnt 2>/dev/null | grep -qE ':(23)[[:space:]]' && u60_telnet="listening"
  ss -lnt 2>/dev/null | grep -qE ':(513|514)[[:space:]]' && u60_r="listening"
fi
if have_cmd systemctl; then
  if systemctl is-active --quiet sshd 2>/dev/null || systemctl is-active --quiet ssh 2>/dev/null; then
    u60_ssh="active"
  fi
  if systemctl is-active --quiet telnet.socket 2>/dev/null; then u60_telnet="active"; fi
  if systemctl is-active --quiet rsh.socket 2>/dev/null; then u60_r="active"; fi
fi
if [ "$u60_telnet" != "inactive" ] || [ "$u60_r" != "inactive" ]; then
  emit "U-60" "서비스관리" "SSH 원격 접속 허용" "LOW" "VULNERABLE" \
    "ssh:${u60_ssh}, telnet:${u60_telnet}, r-service:${u60_r}" \
    "telnet/rsh 등 평문 원격 접속 서비스를 중지하고 SSH만 사용하세요."
elif [ "$u60_ssh" = "inactive" ]; then
  emit "U-60" "서비스관리" "SSH 원격 접속 허용" "LOW" "MANUAL" \
    "SSH 리스닝/서비스 확인 안 됨" \
    "원격 접속을 사용하지 않거나 다른 포트를 사용 중인지 수동 확인하세요."
else
  emit "U-60" "서비스관리" "SSH 원격 접속 허용" "LOW" "SAFE" \
    "ssh:${u60_ssh}, telnet:${u60_telnet}, r-service:${u60_r}" \
    "SSH만 사용 중입니다. 원격 접속 허용 IP 제한을 함께 적용하세요."
fi

# ── U-72 시스템 로깅 설정 ─────────────────────────────────────────────────
u72_rsyslog="inactive"; u72_journald="inactive"; u72_auditd="inactive"
if have_cmd systemctl; then
  systemctl is-active --quiet rsyslog 2>/dev/null && u72_rsyslog="active"
  systemctl is-active --quiet systemd-journald 2>/dev/null && u72_journald="active"
  systemctl is-active --quiet auditd 2>/dev/null && u72_auditd="active"
fi
u72_rules="$(grep -hvE '^[[:space:]]*(#|$)' /etc/rsyslog.conf /etc/rsyslog.d/*.conf 2>/dev/null | wc -l | tr -d ' ')"
if [ "$u72_auditd" = "active" ] && { [ "$u72_rsyslog" = "active" ] || [ "$u72_journald" = "active" ]; }; then
  emit "U-72" "로그관리" "정책에 따른 시스템 로깅 설정" "MEDIUM" "SAFE" \
    "rsyslog:${u72_rsyslog}, journald:${u72_journald}, auditd:${u72_auditd}, rsyslog rules:${u72_rules}" \
    "로깅이 활성화되어 있습니다. 로그 보존 기간과 원격 전송 정책을 확인하세요."
else
  emit "U-72" "로그관리" "정책에 따른 시스템 로깅 설정" "MEDIUM" "VULNERABLE" \
    "rsyslog:${u72_rsyslog}, journald:${u72_journald}, auditd:${u72_auditd}, rsyslog rules:${u72_rules}" \
    "rsyslog/journald와 auditd를 활성화하고 보안 이벤트 로그 정책을 수립하세요."
fi

printf '\n  ]\n}\n'
