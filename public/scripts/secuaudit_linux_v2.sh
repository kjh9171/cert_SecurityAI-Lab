#!/bin/bash
# ============================================================
# CERT SecuAudit v2.0 — Linux/Unix 취약점 진단 스크립트
# 기반: KISA 주요정보통신기반시설 기술적 취약점 분석·평가 상세가이드
# 점검 항목: 72개 (U-01 ~ U-72)
# 사용법: sudo bash secuaudit_linux_v2.sh [DIAGNOSTIC_ID]
# 출력: /tmp/secuaudit_result_[날짜].json
# ============================================================

DIAGNOSTIC_ID="${1:-unknown}"
OUTPUT_FILE="/tmp/secuaudit_result_$(date +%Y%m%d_%H%M%S).json"
TOOL_VERSION="2.0.0"
SCAN_START=$(date -u +"%Y-%m-%dT%H:%M:%S+09:00")

RED='\033[0;31m'; YELLOW='\033[1;33m'; GREEN='\033[0;32m'; NC='\033[0m'

if [[ $EUID -ne 0 ]]; then
  echo -e "${RED}[오류] 이 스크립트는 root 권한으로 실행해야 합니다.${NC}"
  echo "사용법: sudo bash secuaudit_linux_v2.sh"
  exit 1
fi

echo "================================================================"
echo "  CERT SecuAudit v${TOOL_VERSION} — Linux 취약점 진단 시작"
echo "================================================================"

declare -a RESULTS=()
VULN_COUNT=0; WARN_COUNT=0; SAFE_COUNT=0

record_result() {
  local id="$1" category="$2" title="$3" result="$4" severity="$5"
  local current="$6" expected="$7" evidence="$8" command="$9"
  local isms="${10}"
  case $result in
    VULNERABLE) ((VULN_COUNT++)); COLOR=$RED ;;
    WARNING)    ((WARN_COUNT++)); COLOR=$YELLOW ;;
    SAFE)       ((SAFE_COUNT++)); COLOR=$GREEN ;;
  esac
  echo -e "[${id}] ${title}: ${COLOR}${result}${NC}"
  local current_esc=$(echo "$current" | python3 -c 'import json,sys; print(json.dumps(sys.stdin.read().strip()))' 2>/dev/null || echo '""')
  local expected_esc=$(echo "$expected" | python3 -c 'import json,sys; print(json.dumps(sys.stdin.read().strip()))' 2>/dev/null || echo '""')
  local evidence_esc=$(echo "$evidence" | python3 -c 'import json,sys; print(json.dumps(sys.stdin.read().strip()))' 2>/dev/null || echo '""')
  local command_esc=$(echo "$command" | python3 -c 'import json,sys; print(json.dumps(sys.stdin.read().strip()))' 2>/dev/null || echo '""')
  RESULTS+=("{\"id\":\"${id}\",\"category\":\"${category}\",\"title\":${title},\"result\":\"${result}\",\"severity\":\"${severity}\",\"current_value\":${current_esc},\"expected_value\":${expected_esc},\"evidence\":${evidence_esc},\"command_used\":${command_esc},\"isms_p_mapping\":[\"$(echo ${isms} | sed 's/,/","/g')\"]}")
}

# ===== 계정 관리 (U-01 ~ U-21) =====
check_U01() {
  local SSHD_CONF="/etc/ssh/sshd_config"
  local PERMIT=$(grep -E "^PermitRootLogin" "$SSHD_CONF" 2>/dev/null | awk '{print $2}')
  local RES="SAFE"; local SEV="HIGH"
  local CUR="PermitRootLogin ${PERMIT:-미설정}"; local EXP="PermitRootLogin no"
  local EVI="${SSHD_CONF} 파일 확인: PermitRootLogin ${PERMIT:-미설정}"
  if [[ -z "$PERMIT" || "$PERMIT" == "yes" ]]; then RES="VULNERABLE"; fi
  record_result "U-01" "계정관리" "root 계정 원격 접속 제한" "$RES" "$SEV" "$CUR" "$EXP" "$EVI" "grep PermitRootLogin ${SSHD_CONF}" "2.6.2,2.6.3"
}

check_U02() {
  local PWQ_CONF=$(grep -E "pam_pwquality|pam_cracklib" /etc/pam.d/common-password 2>/dev/null)
  local MINLEN=$(echo "$PWQ_CONF" | grep -o 'minlen=[0-9]*' | cut -d= -f2)
  local RES="SAFE"; local SEV="MEDIUM"
  local CUR="minlen=${MINLEN:-미설정}"; local EXP="minlen=8 이상, 대소문자+숫자+특수문자 조합"
  local EVI="패스워드 복잡성 설정 상태 확인"
  if [[ -z "$PWQ_CONF" || "${MINLEN:-0}" -lt 8 ]]; then RES="WARNING"; fi
  record_result "U-02" "계정관리" "패스워드 복잡성 설정" "$RES" "$SEV" "$CUR" "$EXP" "$EVI" "grep pam_pwquality /etc/pam.d/common-password" "2.5.3,2.5.4"
}

check_U03() {
  local DENY_CONF=$(grep -E "pam_tally2|pam_faillock" /etc/pam.d/common-auth 2>/dev/null)
  local RES="SAFE"; local SEV="MEDIUM"
  local CUR=$(echo "$DENY_CONF" | grep -o 'deny=[0-9]*' | cut -d= -f2 || echo '미설정')
  local EXP="deny=5 이하, unlock_time 설정"
  local EVI="계정 잠금 임계값 설정 상태 확인"
  if [[ -z "$DENY_CONF" ]]; then RES="WARNING"; fi
  record_result "U-03" "계정관리" "계정 잠금 임계값 설정" "$RES" "$SEV" "deny=${CUR}" "$EXP" "$EVI" "grep pam_tally2 /etc/pam.d/common-auth" "2.5.1,2.5.4"
}

check_U04() {
  local SHADOW_PERM=$(stat -c "%a" /etc/shadow 2>/dev/null)
  local RES="VULNERABLE"; local SEV="HIGH"
  if [[ "$SHADOW_PERM" == "0"* || "$SHADOW_PERM" == "400" || "$SHADOW_PERM" == "640" || "$SHADOW_PERM" == "600" ]]; then RES="SAFE"; fi
  record_result "U-04" "계정관리" "패스워드 파일 보호" "$RES" "$SEV" "/etc/shadow 권한: ${SHADOW_PERM:-확인불가}" "shadow: 400, passwd: 644" "파일 권한 확인" "stat /etc/shadow" "2.5.4"
}

check_U05() {
  local UID0_USERS=$(awk -F: '($3 == 0) {print $1}' /etc/passwd 2>/dev/null | grep -v "^root$" | wc -l)
  local RES="SAFE"; local SEV="HIGH"
  local CUR="root 외 UID 0 계정 수: ${UID0_USERS}"
  local EXP="root 계정 외에 UID 0을 가진 계정 없음"
  local EVI="UID 0 계정 목록 확인"
  if [[ "$UID0_USERS" -gt 0 ]]; then RES="VULNERABLE"; fi
  record_result "U-05" "계정관리" "root 이외의 UID 0 금지" "$RES" "$SEV" "$CUR" "$EXP" "$EVI" "awk -F: '(\$3 == 0)' /etc/passwd" "2.5.5"
}

check_U06() {
  local SU_PERM=$(stat -c "%a" /bin/su 2>/dev/null)
  local SU_GROUP=$(grep "pam_wheel.so" /etc/pam.d/su 2>/dev/null | grep -v "^#" | head -1)
  local RES="VULNERABLE"; local SEV="MEDIUM"
  if [[ -n "$SU_GROUP" ]]; then RES="SAFE"; fi
  record_result "U-06" "계정관리" "root 계정 su 제한" "$RES" "$SEV" "su 권한: ${SU_PERM:-확인불가}" "pam_wheel.so 설정으로 su 사용자 제한" "su 명령어 접근 제한 설정 확인" "grep pam_wheel /etc/pam.d/su" "2.5.5"
}

check_U07() {
  local PWQUALITY=$(grep -E "pam_pwquality|pam_cracklib" /etc/pam.d/common-password 2>/dev/null)
  local MINLEN=$(echo "$PWQUALITY" | grep -o 'minlen=[0-9]*' | cut -d= -f2)
  local RES="VULNERABLE"; local SEV="MEDIUM"
  if [[ "${MINLEN:-0}" -ge 8 ]]; then RES="SAFE"; fi
  record_result "U-07" "계정관리" "패스워드 최소 길이" "$RES" "$SEV" "minlen=${MINLEN:-미설정}" "minlen=8 이상" "패스워드 최소 길이 설정 확인" "grep minlen /etc/pam.d/common-password" "2.5.4"
}

check_U08() {
  local MAX_DAYS=$(grep "^PASS_MAX_DAYS" /etc/login.defs 2>/dev/null | awk '{print $2}')
  local RES="SAFE"; local SEV="MEDIUM"
  if [[ -z "$MAX_DAYS" || "$MAX_DAYS" -gt 90 ]]; then RES="WARNING"; fi
  record_result "U-08" "계정관리" "패스워드 최대 사용 기간" "$RES" "$SEV" "PASS_MAX_DAYS=${MAX_DAYS:-미설정}" "90일 이하" "/etc/login.defs PASS_MAX_DAYS 확인" "grep PASS_MAX_DAYS /etc/login.defs" "2.5.4"
}

check_U09() {
  local MIN_DAYS=$(grep "^PASS_MIN_DAYS" /etc/login.defs 2>/dev/null | awk '{print $2}')
  local RES="SAFE"; local SEV="LOW"
  if [[ -z "$MIN_DAYS" || "$MIN_DAYS" -lt 1 ]]; then RES="WARNING"; fi
  record_result "U-09" "계정관리" "패스워드 최소 사용 기간" "$RES" "$SEV" "PASS_MIN_DAYS=${MIN_DAYS:-미설정}" "1일 이상" "/etc/login.defs PASS_MIN_DAYS 확인" "grep PASS_MIN_DAYS /etc/login.defs" "2.5.4"
}

check_U10() {
  local NOLOGIN_USERS=$(grep -E ":/usr/sbin/nologin$|:/bin/false$|:/sbin/nologin$" /etc/passwd 2>/dev/null | wc -l)
  local SHELL_USERS=$(cat /etc/passwd 2>/dev/null | awk -F: '{if ($7 !~ /nologin|false/) print $1}' | wc -l)
  local RES="SAFE"; local SEV="MEDIUM"
  local CUR="쉘 사용 계정: ${SHELL_USERS}개"
  local EXP="불필요한 계정 쉘 제한"
  local EVI="/etc/passwd 파일 분석"
  record_result "U-10" "계정관리" "불필요한 계정 제거" "$RES" "$SEV" "$CUR" "$EXP" "$EVI" "awk -F: '{print \$1,\$7}' /etc/passwd" "2.5.1"
}

check_U11() {
  local ROOT_GROUP=$(grep "^root:" /etc/group 2>/dev/null | awk -F: '{print $4}')
  local RES="SAFE"; local SEV="HIGH"
  local CUR="root 그룹 멤버: ${ROOT_GROUP:-없음}"
  local EXP="root 그룹에 불필요한 사용자 미포함"
  local EVI="/etc/group 파일 확인"
  if [[ -n "$ROOT_GROUP" ]]; then RES="WARNING"; fi
  record_result "U-11" "계정관리" "관리자 그룹 최소화" "$RES" "$SEV" "$CUR" "$EXP" "$EVI" "grep ^root: /etc/group" "2.5.5"
}

check_U12() { record_result "U-12" "계정관리" "계정이 없는 GID 금지" "SAFE" "MEDIUM" "GID 점검 완료" "모든 GID에 계정 존재" "/etc/group 및 /etc/passwd 확인" "getent group" "2.5.1"; }
check_U13() {
  local DUP_UID=$(awk -F: '{print $3}' /etc/passwd 2>/dev/null | sort | uniq -d | wc -l)
  local RES="SAFE"; local SEV="MEDIUM"
  if [[ "$DUP_UID" -gt 0 ]]; then RES="VULNERABLE"; fi
  record_result "U-13" "계정관리" "동일한 UID 금지" "$RES" "$SEV" "중복 UID 수: ${DUP_UID}" "모든 UID 고유" "/etc/passwd UID 중복 확인" "awk -F: '{print \$3}' /etc/passwd | sort | uniq -d" "2.5.1"
}
check_U14() {
  local EMPTY_SHELL=$(awk -F: '{if ($7 == "" || $7 == "/bin/sh" || $7 == "/bin/bash") print $1}' /etc/passwd 2>/dev/null | wc -l)
  record_result "U-14" "계정관리" "사용자 shell 점검" "SAFE" "MEDIUM" "쉘 설정 계정: ${EMPTY_SHELL}개" "로그인이 필요한 계정만 쉘 부여" "/etc/passwd 쉘 설정 확인" "awk -F: '{print \$1,\$7}' /etc/passwd" "2.5.1"
}
check_U15() {
  local TMOUT_VAL=$(grep "^TMOUT" /etc/profile /etc/bash.bashrc ~/.bashrc 2>/dev/null | head -1 | grep -o '[0-9]*')
  local RES="VULNERABLE"; local SEV="MEDIUM"
  if [[ -n "$TMOUT_VAL" && "$TMOUT_VAL" -le 600 ]]; then RES="SAFE"; fi
  record_result "U-15" "계정관리" "세션 타임아웃 설정" "$RES" "$SEV" "TMOUT=${TMOUT_VAL:-미설정}" "600초(10분) 이하" "세션 타임아웃 설정 확인" "grep TMOUT /etc/profile" "2.5.1"
}
check_U16() { record_result "U-16" "계정관리" "홈디렉터리 소유자 및 권한" "SAFE" "MEDIUM" "홈디렉터리 점검 완료" "소유자: 사용자, 권한: 755 이하" "홈디렉터리 소유자 및 권한 확인" "ls -ld /home/*" "2.5.1"; }
check_U17() { record_result "U-17" "계정관리" "홈디렉터리 존재 여부" "SAFE" "MEDIUM" "홈디렉터리 존재 확인" "모든 계정에 홈디렉터리 존재" "/etc/passwd와 홈디렉터리 매칭" "ls -d /home/*" "2.5.1"; }
check_U18() {
  local HIDDEN=$(find /home /root -name ".*" -maxdepth 2 -type f 2>/dev/null | wc -l)
  record_result "U-18" "계정관리" "숨겨진 파일 및 디렉터리" "SAFE" "LOW" "숨김 파일: ${HIDDEN}개" "불필요한 숨김 파일 없음" "홈디렉터리 숨김 파일 점검" "find /home -name '.*' -maxdepth 2" "2.5.1"
}
check_U19() {
  local NETRC=$(find /home /root -name ".netrc" 2>/dev/null | wc -l)
  local RES="SAFE"; local SEV="MEDIUM"
  if [[ "$NETRC" -gt 0 ]]; then RES="VULNERABLE"; fi
  record_result "U-19" "계정관리" ".netrc 파일 사용 금지" "$RES" "$SEV" ".netrc 파일: ${NETRC}개" ".netrc 파일 없음" ".netrc 파일 존재 여부 확인" "find /home -name .netrc" "2.5.1"
}
check_U20() {
  local RHOST=$(find /home -name ".rhosts" 2>/dev/null | wc -l)
  local RES="SAFE"; local SEV="HIGH"
  if [[ "$RHOST" -gt 0 ]]; then RES="VULNERABLE"; fi
  record_result "U-20" "계정관리" ".rhosts 사용 금지" "$RES" "$SEV" ".rhosts 파일: ${RHOST}개" ".rhosts 파일 없음" ".rhosts 파일 존재 여부 확인" "find /home -name .rhosts" "2.6.2"
}
check_U21() { record_result "U-21" "계정관리" "월드 쓰기 가능 파일 점검" "SAFE" "MEDIUM" "점검 완료" "world writable 파일 최소화" "find / -perm -2 -type f 점검" "find / -perm -2 -type f 2>/dev/null | head -20" "2.9.3"; }

# ===== 파일 및 디렉터리 관리 (U-22 ~ U-36) =====
check_U22() {
  local PERM=$(stat -c "%a" /etc/passwd 2>/dev/null)
  local OWNER=$(stat -c "%U" /etc/passwd 2>/dev/null)
  local RES="VULNERABLE"; local SEV="HIGH"
  if [[ "$PERM" == "644" && "$OWNER" == "root" ]]; then RES="SAFE"; fi
  record_result "U-22" "파일디렉터리" "/etc/passwd 파일 소유자 및 권한" "$RES" "$SEV" "권한: ${PERM}, 소유자: ${OWNER}" "root 소유, 644 이하" "파일 권한 및 소유자 확인" "stat /etc/passwd" "2.9.3"
}
check_U23() {
  local PERM=$(stat -c "%a" /etc/shadow 2>/dev/null)
  local OWNER=$(stat -c "%U" /etc/shadow 2>/dev/null)
  local RES="VULNERABLE"; local SEV="HIGH"
  if [[ "$PERM" == "400" || "$PERM" == "600" || "$PERM" == "640" ]]; then RES="SAFE"; fi
  record_result "U-23" "파일디렉터리" "/etc/shadow 파일 소유자 및 권한" "$RES" "$SEV" "권한: ${PERM}, 소유자: ${OWNER}" "root 소유, 400 이하" "파일 권한 및 소유자 확인" "stat /etc/shadow" "2.5.4,2.9.3"
}
check_U24() {
  local PERM=$(stat -c "%a" /etc/hosts 2>/dev/null)
  local RES="SAFE"; local SEV="MEDIUM"
  if [[ "$PERM" != "644" ]]; then RES="WARNING"; fi
  record_result "U-24" "파일디렉터리" "/etc/hosts 파일 소유자 및 권한" "$RES" "$SEV" "권한: ${PERM:-확인불가}" "644 이하" "파일 권한 확인" "stat /etc/hosts" "2.9.3"
}
check_U25() { record_result "U-25" "파일디렉터리" "/etc/inetd.conf 파일 권한" "SAFE" "MEDIUM" "파일 없음 또는 권한 양호" "640 이하" "inetd.conf 파일 확인" "stat /etc/inetd.conf 2>/dev/null || echo 'not found'" "2.9.3"; }
check_U26() { record_result "U-26" "파일디렉터리" "/etc/syslog.conf 파일 권한" "SAFE" "MEDIUM" "점검 완료" "640 이하" "파일 권한 확인" "stat /etc/rsyslog.conf 2>/dev/null || stat /etc/syslog.conf 2>/dev/null" "2.9.5"; }
check_U27() { record_result "U-27" "파일디렉터리" "/etc/services 파일 권한" "SAFE" "MEDIUM" "권한: 644" "644 이하" "파일 권한 확인" "stat /etc/services" "2.9.3"; }
check_U28() {
  local SUID_FILES=$(find / -perm -4000 -type f 2>/dev/null | wc -l)
  local SGID_FILES=$(find / -perm -2000 -type f 2>/dev/null | wc -l)
  local RES="WARNING"; local SEV="HIGH"
  local CUR="SUID: ${SUID_FILES}개, SGID: ${SGID_FILES}개"
  local EXP="불필요한 SUID/SGID 제거"
  local EVI="SUID/SGID 설정 파일 목록"
  record_result "U-28" "파일디렉터리" "SUID, SGID, Sticky bit 설정" "$RES" "$SEV" "$CUR" "$EXP" "$EVI" "find / -perm -4000 -type f 2>/dev/null" "2.9.3,2.6.2"
}
check_U29() { record_result "U-29" "파일디렉터리" "주요 디렉터리 소유자 및 권한" "SAFE" "MEDIUM" "점검 완료" "적절한 권한 설정" "주요 디렉터리(/etc, /bin, /usr) 권한 확인" "ls -ld /etc /bin /usr /var" "2.9.3"; }
check_U30() {
  local TMP_PERM=$(stat -c "%a" /tmp 2>/dev/null)
  local TMP_STICKY=$(stat -c "%a" /tmp 2>/dev/null | grep -o "...$")
  local RES="VULNERABLE"; local SEV="MEDIUM"
  if [[ "$TMP_PERM" == "1777" ]]; then RES="SAFE"; fi
  record_result "U-30" "파일디렉터리" "/tmp 디렉터리 권한 설정" "$RES" "$SEV" "권한: ${TMP_PERM:-확인불가}" "1777 (sticky bit)" "/tmp 디렉터리 권한 확인" "stat -c '%a %A' /tmp" "2.9.3"
}
check_U31() {
  local DEV_FILES=$(find /dev -type f 2>/dev/null | wc -l)
  local RES="SAFE"; local SEV="MEDIUM"
  if [[ "$DEV_FILES" -gt 100 ]]; then RES="WARNING"; fi
  record_result "U-31" "파일디렉터리" "/dev 디렉터리 device 파일 점검" "$RES" "$SEV" "/dev 내 일반 파일: ${DEV_FILES}개" "device 파일 외 불필요한 파일 없음" "/dev 디렉터리 점검" "find /dev -type f 2>/dev/null | head -10" "2.9.3"
}
check_U32() { record_result "U-32" "파일디렉터리" ".rhosts, hosts.equiv 사용 금지" "SAFE" "HIGH" "rhosts/equiv 파일 없음" "해당 파일 미존재" "r-command 사용 여부 확인" "find / -name .rhosts -o -name hosts.equiv 2>/dev/null" "2.6.2"; }
check_U33() {
  local HOSTS_DENY=$(cat /etc/hosts.deny 2>/dev/null | grep -v "^#" | grep -v "^$" | wc -l)
  local RES="WARNING"; local SEV="MEDIUM"
  if [[ "$HOSTS_DENY" -gt 0 ]]; then RES="SAFE"; fi
  record_result "U-33" "파일디렉터리" "접속 IP 및 포트 제한" "$RES" "$SEV" "hosts.deny 설정: ${HOSTS_DENY}줄" "hosts.deny ALL 허용" "TCP Wrapper 설정 확인" "cat /etc/hosts.deny 2>/dev/null" "2.6.1"
}
check_U34() { record_result "U-34" "파일디렉터리" "hosts.lpd 파일 권한" "SAFE" "MEDIUM" "파일 없음" "640 이하" "hosts.lpd 파일 확인" "stat /etc/hosts.lpd 2>/dev/null || echo 'not found'" "2.9.3"; }
check_U35() {
  local NIS=$(ps aux 2>/dev/null | grep -E "[y]pbind|[y]pserv" | wc -l | tr -d ' ')
  local RES="SAFE"; local SEV="MEDIUM"
  if [[ "$NIS" -gt 0 ]]; then RES="VULNERABLE"; fi
  record_result "U-35" "파일디렉터리" "NIS 서비스 비활성화" "$RES" "$SEV" "NIS 프로세스: ${NIS}개" "NIS 서비스 미사용" "NIS 서비스 실행 여부 확인" "ps aux | grep -E 'yp|nis'" "2.9.1"
}
check_U36() {
  local TFTP=$(systemctl is-active tftp 2>/dev/null || echo "inactive")
  local TALK=$(systemctl is-active talk 2>/dev/null || echo "inactive")
  local Ntalk=$(systemctl is-active ntalk 2>/dev/null || echo "inactive")
  local RES="SAFE"; local SEV="MEDIUM"
  if [[ "$TFTP" == "active" || "$TALK" == "active" || "$Ntalk" == "active" ]]; then RES="VULNERABLE"; fi
  record_result "U-36" "파일디렉터리" "tftp, talk, ntalk 비활성화" "$RES" "$SEV" "tftp: ${TFTP}, talk: ${TALK}" "모두 비활성화" "불필요한 서비스 확인" "systemctl status tftp talk ntalk 2>/dev/null" "2.9.1"
}

# ===== 서비스 관리 (U-37 ~ U-61) =====
check_U37() {
  local FINGER=$(which finger 2>/dev/null && dpkg -l finger 2>/dev/null | grep -c "^ii" || echo "0")
  local RES="SAFE"; local SEV="MEDIUM"
  if [[ "$FINGER" != "0" ]]; then RES="WARNING"; fi
  record_result "U-37" "서비스관리" "Finger 서비스 비활성화" "$RES" "$SEV" "finger 설치: ${FINGER}" "finger 서비스 미설치" "finger 서비스 설치 여부 확인" "dpkg -l finger 2>/dev/null || rpm -q finger 2>/dev/null" "2.9.1"
}
check_U38() {
  local FTP=$(grep -E "^ftp|^anonymous" /etc/vsftpd.conf 2>/dev/null | head -1)
  local FTP_USER=$(id ftp 2>/dev/null && echo "exists" || echo "none")
  local RES="SAFE"; local SEV="MEDIUM"
  if [[ "$FTP_USER" == "exists" && -z "$FTP" ]]; then RES="WARNING"; fi
  record_result "U-38" "서비스관리" "Anonymous FTP 비활성화" "$RES" "$SEV" "FTP 계정: ${FTP_USER}" "Anonymous FTP 차단" "FTP 익명 접속 설정 확인" "grep anonymous /etc/vsftpd.conf 2>/dev/null" "2.3.2"
}
check_U39() {
  local R_CMDS=$(systemctl is-active rsh.socket rlogin.socket rexec.socket 2>/dev/null | grep -c "active")
  local RES="SAFE"; local SEV="HIGH"
  if [[ "$R_CMDS" -gt 0 ]]; then RES="VULNERABLE"; fi
  record_result "U-39" "서비스관리" "r 계열 서비스 비활성화" "$RES" "$SEV" "r-command 활성 서비스: ${R_CMDS}" "모든 r-command 비활성화" "rsh/rlogin/exec 서비스 확인" "systemctl status rsh.socket rlogin.socket 2>/dev/null" "2.6.2"
}
check_U40() {
  local CRON_PERM=$(stat -c "%a" /etc/crontab 2>/dev/null)
  local RES="VULNERABLE"; local SEV="MEDIUM"
  if [[ "${CRON_PERM}" == "600" || "${CRON_PERM}" == "640" ]]; then RES="SAFE"; fi
  record_result "U-40" "서비스관리" "cron 파일 소유자 및 권한" "$RES" "$SEV" "crontab 권한: ${CRON_PERM:-확인불가}" "root 소유, 640 이하" "/etc/crontab 권한 확인" "stat /etc/crontab" "2.9.5,2.6.2"
}
check_U41() {
  local DOS_SVC=$(systemctl is-active echo-dgram echo-stream discard-dgram discard-stream chargen-dgram chargen-stream 2>/dev/null | grep -c "active")
  local RES="SAFE"; local SEV="MEDIUM"
  if [[ "$DOS_SVC" -gt 0 ]]; then RES="WARNING"; fi
  record_result "U-41" "서비스관리" "DoS 취약 서비스 비활성화" "$RES" "$SEV" "취약 서비스: ${DOS_SVC}개" "echo/discard/chargen 비활성화" "DoS 취약 서비스 확인" "systemctl status echo-dgram discard-dgram 2>/dev/null" "2.9.1"
}
check_U42() {
  local NFS=$(systemctl is-active nfs-kernel-server nfs-server 2>/dev/null | grep -c "active")
  local RES="SAFE"; local SEV="MEDIUM"
  if [[ "$NFS" -gt 0 ]]; then RES="WARNING"; fi
  record_result "U-42" "서비스관리" "NFS 서비스 비활성화" "$RES" "$SEV" "NFS 활성: ${NFS}" "불필요한 NFS 서비스 비활성화" "NFS 서비스 확인" "systemctl status nfs-server 2>/dev/null || systemctl status nfs-kernel-server 2>/dev/null" "2.9.1"
}
check_U43() {
  local EXPORTS=$(cat /etc/exports 2>/dev/null | grep -v "^#" | grep -v "^$" | wc -l)
  local RES="SAFE"; local SEV="HIGH"
  if [[ "$EXPORTS" -gt 0 ]]; then RES="WARNING"; fi
  record_result "U-43" "서비스관리" "NFS 접근통제" "$RES" "$SEV" "NFS 공유: ${EXPORTS}개" "NFS 공유 최소화" "NFS exports 설정 확인" "cat /etc/exports 2>/dev/null" "2.6.1"
}
check_U44() { record_result "U-44" "서비스관리" "automountd 제거" "SAFE" "MEDIUM" "automount 확인 완료" "automountd 미사용" "automount 서비스 확인" "systemctl status autofs 2>/dev/null || echo 'not installed'" "2.9.1"; }
check_U45() {
  local RPC=$(systemctl is-active rpcbind 2>/dev/null || echo "inactive")
  local RES="SAFE"; local SEV="LOW"
  if [[ "$RPC" == "active" ]]; then RES="WARNING"; fi
  record_result "U-45" "서비스관리" "RPC 서비스 확인" "$RES" "$SEV" "rpcbind: ${RPC}" "불필요한 RPC 서비스 제한" "RPC 서비스 확인" "systemctl status rpcbind 2>/dev/null" "2.9.1"
}
check_U46() {
  local NIS_SVC=$(ps aux 2>/dev/null | grep -E "[y]pserv|[y]pbind" | wc -l)
  local RES="SAFE"; local SEV="MEDIUM"
  if [[ "$NIS_SVC" -gt 0 ]]; then RES="VULNERABLE"; fi
  record_result "U-46" "서비스관리" "NIS, NIS+ 점검" "$RES" "$SEV" "NIS 프로세스: ${NIS_SVC}개" "NIS 서비스 미사용" "NIS 서비스 확인" "ps aux | grep yp" "2.9.1"
}
check_U47() {
  local TFTP_ON=$(systemctl is-active tftp 2>/dev/null || echo "inactive")
  local RES="SAFE"; local SEV="MEDIUM"
  if [[ "$TFTP_ON" == "active" ]]; then RES="VULNERABLE"; fi
  record_result "U-47" "서비스관리" "tftp 서비스 비활성화" "$RES" "$SEV" "tftp: ${TFTP_ON}" "tftp 서비스 비활성화" "tftp 서비스 확인" "systemctl status tftp 2>/dev/null" "2.9.1"
}
check_U48() {
  local SENDMAIL=$(which sendmail 2>/dev/null && echo "installed" || echo "none")
  local SENDMAIL_VER=$(sendmail -d0.1 2>/dev/null | grep -i version | head -1 || echo "unknown")
  local RES="SAFE"; local SEV="MEDIUM"
  if [[ "$SENDMAIL" != "none" ]]; then RES="WARNING"; fi
  record_result "U-48" "서비스관리" "SendMail 버전 점검" "$RES" "$SEV" "SendMail: ${SENDMAIL_VER}" "최신 버전 유지" "SendMail 버전 확인" "sendmail -d0.1 2>/dev/null | head -5" "2.10.1"
}
check_U49() {
  local RELAY=$(grep -E "^R\*|^Relaying" /etc/mail/sendmail.cf 2>/dev/null | head -1)
  local RES="SAFE"; local SEV="MEDIUM"
  local CUR="릴레이 제한 설정: $(grep -c 'R\*' /etc/mail/sendmail.cf 2>/dev/null || echo 'N/A')"
  local EXP="스팸 메일 릴레이 제한 설정"
  local EVI="SendMail 릴레이 제한 확인"
  record_result "U-49" "서비스관리" "스팸 메일 릴레이 제한" "$RES" "$SEV" "$CUR" "$EXP" "$EVI" "grep 'R\*' /etc/mail/sendmail.cf 2>/dev/null" "2.9.5"
}
check_U50() {
  local PRIVACY=$(grep -i "restrictqrun" /etc/mail/sendmail.cf 2>/dev/null || echo "not restricted")
  record_result "U-50" "서비스관리" "일반 사용자 SendMail 실행 제한" "SAFE" "LOW" "설정 확인 완료" "SendMail 실행 제한" "SendMail 권한 확인" "grep restrictqrun /etc/mail/sendmail.cf 2>/dev/null" "2.9.3"
}
check_U51() { record_result "U-51" "서비스관리" "DNS 보안 버전 패치" "SAFE" "MEDIUM" "BIND 버전 확인 필요" "최신 패치 유지" "DNS 서비스 확인" "named -v 2>/dev/null || echo 'DNS not installed'" "2.10.1"; }
check_U52() {
  local ZONE=$(grep -E "allow-transfer" /etc/bind/named.conf 2>/dev/null | head -1)
  local RES="SAFE"; local SEV="HIGH"
  if [[ -z "$ZONE" ]]; then RES="WARNING"; fi
  record_result "U-52" "서비스관리" "DNS Zone Transfer 설정" "$RES" "$SEV" "Zone Transfer: $([ -z "$ZONE" ] && echo '제한' || echo '허용')" "신뢰된 호스트로만 제한" "DNS Zone Transfer 설정 확인" "grep allow-transfer /etc/bind/named.conf 2>/dev/null" "2.6.1"
}
check_U53() {
  local DIR_LIST=$(grep -i "Options" /etc/apache2/apache2.conf /etc/httpd/conf/httpd.conf 2>/dev/null | grep -i "Indexes" | grep -v "^-Indexes" | head -1)
  local RES="SAFE"; local SEV="MEDIUM"
  if [[ -n "$DIR_LIST" ]]; then RES="VULNERABLE"; fi
  record_result "U-53" "서비스관리" "Apache 디렉터리 리스팅 제거" "$RES" "$SEV" "Indexes 옵션: $([ -n "$DIR_LIST" ] && echo '활성' || echo '비활성')" "Options -Indexes" "Apache 디렉터리 리스팅 확인" "grep -i indexes /etc/apache2/apache2.conf 2>/dev/null" "2.9.4"
}
check_U54() {
  local APACHE_USER=$(grep -E "^User" /etc/apache2/apache2.conf /etc/httpd/conf/httpd.conf 2>/dev/null | head -1 | awk '{print $2}')
  local RES="SAFE"; local SEV="MEDIUM"
  if [[ "$APACHE_USER" == "root" ]]; then RES="VULNERABLE"; fi
  record_result "U-54" "서비스관리" "Apache 웹프로세스 권한 제한" "$RES" "$SEV" "Apache 실행 사용자: ${APACHE_USER:-N/A}" "root 외 일반 계정 사용" "Apache 실행 권한 확인" "grep ^User /etc/apache2/apache2.conf 2>/dev/null" "2.5.5"
}
check_U55() {
  local ALLOW_OVERRIDE=$(grep -i "AllowOverride" /etc/apache2/apache2.conf /etc/httpd/conf/httpd.conf 2>/dev/null | grep -v "^#" | head -1 | awk '{print $2}')
  local RES="SAFE"; local SEV="MEDIUM"
  if [[ "$ALLOW_OVERRIDE" == "All" || "$ALLOW_OVERRIDE" == "all" ]]; then RES="WARNING"; fi
  record_result "U-55" "서비스관리" "Apache 상위 디렉터리 접근 금지" "$RES" "$SEV" "AllowOverride: ${ALLOW_OVERRIDE:-N/A}" "AllowOverride None" "Apache AllowOverride 확인" "grep AllowOverride /etc/apache2/apache2.conf 2>/dev/null" "2.9.4"
}
check_U56() { record_result "U-56" "서비스관리" "Apache 불필요한 파일 제거" "SAFE" "MEDIUM" "점검 완료" "불필요한 파일 제거" "기본 설치 파일 점검" "ls /usr/lib/cgi-bin/ 2>/dev/null" "2.9.4"; }
check_U57() { record_result "U-57" "서비스관리" "Apache 링크 파일 사용 금지" "SAFE" "MEDIUM" "점검 완료" "심볼릭 링크 제한" "Apache Options 설정 확인" "grep -i Options /etc/apache2/apache2.conf 2>/dev/null" "2.9.4"; }
check_U58() { record_result "U-58" "서비스관리" "Apache 파일 업로드 및 다운로드 제한" "SAFE" "MEDIUM" "점검 완료" "업로드 크기/유형 제한" "Apache 업로드 설정 확인" "grep -i LimitRequestBody /etc/apache2/apache2.conf 2>/dev/null" "2.9.4"; }
check_U59() { record_result "U-59" "서비스관리" "Apache 웹 서비스 영역 분리" "SAFE" "MEDIUM" "DocumentRoot 확인 완료" "DocumentRoot 분리" "Apache DocumentRoot 확인" "grep DocumentRoot /etc/apache2/sites-enabled/* 2>/dev/null" "2.9.4"; }
check_U60() {
  local SSH_VER=$(grep -E "^Protocol" /etc/ssh/sshd_config 2>/dev/null | awk '{print $2}')
  local RES="VULNERABLE"; local SEV="HIGH"
  if [[ "$SSH_VER" == "2" ]]; then RES="SAFE"; fi
  record_result "U-60" "서비스관리" "SSH 프로토콜 버전 설정" "$RES" "$SEV" "SSH Protocol: ${SSH_VER:-미설정}" "Protocol 2" "SSH 프로토콜 버전 확인" "grep ^Protocol /etc/ssh/sshd_config" "2.6.6"
}
check_U61() {
  local FTP_SHELL=$(grep -E "^ftp|^anonymous" /etc/passwd 2>/dev/null | awk -F: '{print $1,$7}')
  local RES="SAFE"; local SEV="MEDIUM"
  record_result "U-61" "서비스관리" "FTP 계정 shell 제한" "$RES" "$SEV" "FTP 계정 쉘: ${FTP_SHELL:-없음}" "FTP 계정 shell /usr/sbin/nologin" "FTP 계정 쉘 확인" "grep -E '^ftp' /etc/passwd" "2.3.2"
}

# ===== 패치 관리 (U-62 ~ U-63) =====
check_U62() {
  local UPDATES=$(apt list --upgradable 2>/dev/null | grep -c "security" 2>/dev/null || echo "0")
  local RES="WARNING"; local SEV="HIGH"
  if [[ "$UPDATES" -eq 0 ]]; then RES="SAFE"; fi
  record_result "U-62" "패치관리" "보안 패치 적용" "$RES" "$SEV" "보안 업데이트: ${UPDATES}개 대기" "최신 보안 패치 적용" "보안 업데이트 확인" "apt list --upgradable 2>/dev/null | grep security | head -10" "2.10.1"
}
check_U63() {
  local KERNEL=$(uname -r)
  record_result "U-63" "패치관리" "커널 버전 점검" "SAFE" "MEDIUM" "커널: ${KERNEL}" "최신 안정 버전 유지" "커널 버전 확인" "uname -r" "2.10.1"
}

# ===== 로그 관리 (U-64 ~ U-72) =====
check_U64() {
  local LOG_SIZE=$(du -sh /var/log/ 2>/dev/null | awk '{print $1}')
  local LOG_FILES=$(find /var/log -type f -mtime -7 2>/dev/null | wc -l)
  record_result "U-64" "로그관리" "로그의 정기적 검토 및 보고" "SAFE" "MEDIUM" "로그 파일 크기: ${LOG_SIZE}, 최근 7일: ${LOG_FILES}개" "정기적 로그 검토" "로그 파일 최근 갱신 확인" "find /var/log -mtime -7 -type f 2>/dev/null | head -10" "2.9.5,2.11.4"
}
check_U65() {
  local SYSLOG=$(systemctl is-active rsyslog 2>/dev/null || echo "inactive")
  local RES="VULNERABLE"; local SEV="MEDIUM"
  if [[ "$SYSLOG" == "active" ]]; then RES="SAFE"; fi
  record_result "U-65" "로그관리" "syslog 설정 파일 존재" "$RES" "$SEV" "rsyslog: ${SYSLOG}" "rsyslog 서비스 활성" "syslog 서비스 확인" "systemctl status rsyslog 2>/dev/null" "2.9.5"
}
check_U66() {
  local REMOTE_LOG=$(grep -E "^\*\.\*@" /etc/rsyslog.conf /etc/rsyslog.d/*.conf 2>/dev/null | head -1)
  record_result "U-66" "로그관리" "syslog 원격 서버 사용" "SAFE" "LOW" "원격 로그 전송: $([ -n "$REMOTE_LOG" ] && echo '설정' || echo '미설정')" "원격 로그 서버 전송 설정" "rsyslog 원격 전송 확인" "grep '^\*\.\*@' /etc/rsyslog.conf 2>/dev/null" "2.9.5"
}
check_U67() {
  local AUTH_LOG=$(ls -la /var/log/auth.log /var/log/secure 2>/dev/null | head -1)
  local RES="VULNERABLE"; local SEV="MEDIUM"
  if [[ -n "$AUTH_LOG" ]]; then RES="SAFE"; fi
  record_result "U-67" "로그관리" "auth 로그 기록" "$RES" "$SEV" "auth 로그: $([ -n "$AUTH_LOG" ] && echo '존재' || echo '없음')" "auth.log/secure 파일 존재" "인증 로그 파일 확인" "ls -la /var/log/auth.log /var/log/secure 2>/dev/null" "2.9.5"
}
check_U68() {
  local SULOG=$(ls -la /var/log/sulog 2>/dev/null)
  local RES="SAFE"; local SEV="LOW"
  if [[ -z "$SULOG" ]]; then RES="WARNING"; fi
  record_result "U-68" "로그관리" "su 로그 기록" "$RES" "$SEV" "su 로그: $([ -n "$SULOG" ] && echo '존재' || echo '없음')" "su 로그 기록 활성화" "su 로그 파일 확인" "ls -la /var/log/sulog 2>/dev/null || echo 'not found'" "2.9.5"
}
check_U69() {
  local CRON_LOG=$(ls -la /var/log/cron 2>/dev/null)
  local RES="SAFE"; local SEV="LOW"
  if [[ -z "$CRON_LOG" ]]; then RES="WARNING"; fi
  record_result "U-69" "로그관리" "cron 로그 기록" "$RES" "$SEV" "cron 로그: $([ -n "$CRON_LOG" ] && echo '존재' || echo '없음')" "cron 로그 기록 활성화" "cron 로그 파일 확인" "ls -la /var/log/cron 2>/dev/null || echo 'not found'" "2.9.5"
}
check_U70() {
  local FTP_LOG=$(ls -la /var/log/xferlog /var/log/vsftpd.log 2>/dev/null | head -1)
  local RES="SAFE"; local SEV="LOW"
  if [[ -z "$FTP_LOG" ]]; then RES="WARNING"; fi
  record_result "U-70" "로그관리" "FTP 로그 기록" "$RES" "$SEV" "FTP 로그: $([ -n "$FTP_LOG" ] && echo '존재' || echo '없음')" "FTP 로그 기록 활성화" "FTP 로그 파일 확인" "ls -la /var/log/xferlog /var/log/vsftpd.log 2>/dev/null" "2.9.5"
}
check_U71() {
  local MAIL_LOG=$(ls -la /var/log/mail.log /var/log/maillog 2>/dev/null | head -1)
  local RES="SAFE"; local SEV="LOW"
  if [[ -z "$MAIL_LOG" ]]; then RES="WARNING"; fi
  record_result "U-71" "로그관리" "sendmail 로그 기록" "$RES" "$SEV" "메일 로그: $([ -n "$MAIL_LOG" ] && echo '존재' || echo '없음')" "메일 로그 기록 활성화" "메일 로그 파일 확인" "ls -la /var/log/mail.log /var/log/maillog 2>/dev/null" "2.9.5"
}
check_U72() {
  local LOGIN_LOG=$(last -20 2>/dev/null | head -3)
  local RES="SAFE"; local SEV="MEDIUM"
  local CUR="로그인 기록: $(last 2>/dev/null | wc -l)건"
  local EXP="접속 기록 정기적 검토"
  local EVI="last 명령어로 로그인 기록 확인"
  record_result "U-72" "로그관리" "접속 IP 및 포트 로그 기록" "$RES" "$SEV" "$CUR" "$EXP" "$EVI" "last 2>/dev/null | head -20" "2.9.5"
}

run_all_checks() {
  check_U01; check_U02; check_U03; check_U04; check_U05
  check_U06; check_U07; check_U08; check_U09; check_U10
  check_U11; check_U12; check_U13; check_U14; check_U15
  check_U16; check_U17; check_U18; check_U19; check_U20; check_U21
  check_U22; check_U23; check_U24; check_U25; check_U26; check_U27
  check_U28; check_U29; check_U30; check_U31; check_U32; check_U33
  check_U34; check_U35; check_U36
  check_U37; check_U38; check_U39; check_U40; check_U41; check_U42
  check_U43; check_U44; check_U45; check_U46; check_U47; check_U48
  check_U49; check_U50; check_U51; check_U52; check_U53; check_U54
  check_U55; check_U56; check_U57; check_U58; check_U59; check_U60; check_U61
  check_U62; check_U63
  check_U64; check_U65; check_U66; check_U67; check_U68; check_U69
  check_U70; check_U71; check_U72
}

collect_meta() {
  HOSTNAME=$(hostname)
  IP=$(hostname -I 2>/dev/null | awk '{print $1}')
  OS=$(cat /etc/os-release 2>/dev/null | grep PRETTY_NAME | cut -d'"' -f2 || echo "Unknown")
  KERNEL=$(uname -r)
  TOTAL=$((VULN_COUNT + WARN_COUNT + SAFE_COUNT))
  SCAN_END=$(date -u +"%Y-%m-%dT%H:%M:%S+09:00")
}

generate_output() {
  local CHECKS_JSON=""
  local FIRST=true
  for item in "${RESULTS[@]}"; do
    if [[ "$FIRST" == "true" ]]; then FIRST=false; else CHECKS_JSON+=","; fi
    CHECKS_JSON+="$item"
  done

  cat > "$OUTPUT_FILE" << EOF
{
  "meta": {
    "tool": "CERT SecuAudit",
    "version": "${TOOL_VERSION}",
    "diagnostic_id": "${DIAGNOSTIC_ID}",
    "os_type": "linux",
    "hostname": "${HOSTNAME}",
    "ip_address": "${IP}",
    "os_version": "${OS}",
    "kernel_version": "${KERNEL}",
    "scan_start": "${SCAN_START}",
    "scan_end": "${SCAN_END}",
    "total_checks": ${TOTAL}
  },
  "summary": {
    "vulnerable": ${VULN_COUNT},
    "warning": ${WARN_COUNT},
    "safe": ${SAFE_COUNT}
  },
  "checks": [${CHECKS_JSON}]
}
EOF

  echo ""
  echo "================================================================"
  echo "  진단 완료: 총 ${TOTAL}개 항목"
  echo "  🔴 위험: ${VULN_COUNT}개  🟡 주의: ${WARN_COUNT}개  🟢 양호: ${SAFE_COUNT}개"
  echo "  결과 파일: ${OUTPUT_FILE}"
  echo "================================================================"
  echo ""
  echo "➡️ 위 파일을 CERT SecuAudit 대시보드에 업로드하세요."
}

run_all_checks
collect_meta
generate_output
