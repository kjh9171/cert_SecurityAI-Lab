#!/bin/bash
# =============================================================================
# CERT SecuAudit - KISA Network Device Diagnostic Script v1.0
# =============================================================================
# KISA 가이드라인 기반 네트워크 장비/서버 보안 점검 스크립트
# - 주요정보통신기반시설 기술적 취약점 분석·평가 가이드 (2023)
# - Unix서버 U-49~66 (SNMP/FTP/Telnet/DNS 등) 및 일반 네트워크 보안 권고 기반
# - ISMS-P 인증 통제항목 매핑 (NET-01 ~ NET-15)
#
# 사용법: sudo ./kisa-network.sh [--target NAME] [--output FILE]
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
[[ -z "$OUTPUT_FILE" ]] && OUTPUT_FILE="kisa-network-$(date +%Y%m%d_%H%M%S).json"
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
echo "🔒 CERT SecuAudit KISA Network Device v1.0"
echo "🎯 대상: ${TARGET} | OS: ${OS_PRETTY}"
echo "📅 ${TIMESTAMP}"
echo ""

# =============================================================================
# KISA-NET-001: SNMP 서비스 비활성화 (if present)
# =============================================================================
echo "[1/15] KISA-NET-001 SNMP 서비스 비활성화..."
SNMP_RUNNING=$(systemctl is-active snmpd 2>/dev/null || echo "inactive")
SNMPD_RUNNING=$(systemctl is-active snmpd 2>/dev/null || echo "inactive")
SNMPD_CONF="/etc/snmp/snmpd.conf"
if [[ "$SNMP_RUNNING" == "active" || "$SNMPD_RUNNING" == "active" ]]; then
  COMMUNITY=$(grep -i "^[[:space:]]*community" $SNMPD_CONF 2>/dev/null | awk '{print $2}' | head -1)
  if [[ "$COMMUNITY" == "public" || "$COMMUNITY" == "private" ]]; then
    add_finding "KISA-NET-001" "SNMP 서비스 비활성화" "네트워크보안" "high" \
      "기본 SNMP community string 사용" "SNMP community: ${COMMUNITY}" \
      "community 문자열 변경 또는 SNMP 서비스 비활성화" \
      "community=${COMMUNITY}, status=active" "non_compliant"
  else
    add_finding "KISA-NET-001" "SNMP 서비스 비활성화" "네트워크보안" "medium" \
      "SNMP 서비스 실행 중" "community: ${COMMUNITY}" \
      "비표준 community 문자열 사용 중" \
      "community=${COMMUNITY}, status=active" "compliant"
  fi
else
  add_finding "KISA-NET-001" "SNMP 서비스 비활성화" "네트워크보안" "low" \
    "SNMP 서비스 비활성화" "snmpd: inactive" \
    "현재 설정을 유지하세요." "status=inactive" "compliant"
fi

# =============================================================================
# KISA-NET-002: Telnet 서비스 비활성화
# =============================================================================
echo "[2/15] KISA-NET-002 Telnet 서비스 비활성화..."
TELNET_RUNNING=$(systemctl is-active telnetd 2>/dev/null || echo "inactive")
INETD_RUNNING=$(systemctl is-active inetd 2>/dev/null || echo "inactive")
if [[ "$TELNET_RUNNING" == "active" ]]; then
  add_finding "KISA-NET-002" "Telnet 서비스 비활성화" "네트워크보안" "critical" \
    "Telnet 서비스 활성화" "telnetd: active" \
    "telnetd 비활성화 및 SSH 사용" "status=active" "non_compliant"
elif [[ "$INETD_RUNNING" == "active" ]]; then
  TELNET_INETD=$(grep -i "^[[:space:]]*telnet" /etc/inetd.conf /etc/xinetd.d/* 2>/dev/null | head -1)
  if [[ -n "$TELNET_INETD" ]]; then
    add_finding "KISA-NET-002" "Telnet 서비스 비활성화" "네트워크보안" "critical" \
      "Telnet inetd 활성화" "inetd + telnet config" \
      "inetd.conf 내 telnet 라인 제거" "status=inetd" "non_compliant"
  else
    add_finding "KISA-NET-002" "Telnet 서비스 비활성화" "네트워크보안" "low" \
      "Telnet 비활성화" "inetd: active, no telnet" \
      "현재 설정을 유지하세요." "status=inetd" "compliant"
  fi
else
  add_finding "KISA-NET-002" "Telnet 서비스 비활성화" "네트워크보안" "low" \
    "Telnet 서비스 비활성화" "telnetd: inactive, inetd: ${INETD_RUNNING}" \
    "현재 설정을 유지하세요." "status=inactive" "compliant"
fi

# =============================================================================
# KISA-NET-003: FTP 서비스 비활성화
# =============================================================================
echo "[3/15] KISA-NET-003 FTP 서비스 비활성화..."
FTP_RUNNING=$(systemctl is-active vsftpd 2>/dev/null || echo "inactive")
PROFTP_RUNNING=$(systemctl is-active proftpd 2>/dev/null || echo "inactive")
if [[ "$FTP_RUNNING" == "active" ]]; then
  add_finding "KISA-NET-003" "FTP 서비스 비활성화" "네트워크보안" "high" \
    "FTP 서비스 활성화" "vsftpd: active" \
    "vsftpd 비활성화 및 SFTP 사용" "status=active" "non_compliant"
elif [[ "$PROFTP_RUNNING" == "active" ]]; then
  add_finding "KISA-NET-003" "FTP 서비스 비활성화" "네트워크보안" "high" \
    "FTP 서비스 활성화" "proftpd: active" \
    "proftpd 비활성화 및 SFTP 사용" "status=active" "non_compliant"
else
  add_finding "KISA-NET-003" "FTP 서비스 비활성화" "네트워크보안" "low" \
    "FTP 서비스 비활성화" "vsftpd: ${FTP_RUNNING}, proftpd: ${PROFTP_RUNNING}" \
    "현재 설정을 유지하세요." "status=inactive" "compliant"
fi

# =============================================================================
# KISA-NET-004: HTTP 관리 인터페이스 비활성화 (장비)
# =============================================================================
echo "[4/15] KISA-NET-004 HTTP 관리 인터페이스 비활성화..."
HTTP_RUNNING=$(systemctl is-active nginx 2>/dev/null || echo "inactive")
APACHE_RUNNING=$(systemctl is-active apache2 2>/dev/null || echo "inactive")
HTTPD_RUNNING=$(systemctl is-active httpd 2>/dev/null || echo "inactive")
if [[ "$HTTP_RUNNING" == "active" ]] || [[ "$APACHE_RUNNING" == "active" ]] || [[ "$HTTPD_RUNNING" == "active" ]]; then
  if [[ -f /etc/nginx/conf.d/default.conf ]]; then
    LISTEN_NGINX=$(grep -i "^[[:space:]]*listen" /etc/nginx/conf.d/default.conf | head -1)
  fi
  if [[ -f /etc/apache2/sites-enabled/000-default.conf ]]; then
    LISTEN_APACHE=$(grep -i "^[[:space:]]*Listen" /etc/apache2/sites-enabled/000-default.conf | head -1)
  fi
  LISTEN_PORTS=$(echo "${LISTEN_NGINX} ${LISTEN_APACHE}" | grep -oE '[0-9]+' | sort -u | tr '\n' ',')
  if echo "$LISTEN_PORTS" | grep -qE "80,|80$"; then
    add_finding "KISA-NET-004" "HTTP 관리 인터페이스 비활성화" "네트워크보안" "high" \
      "HTTP(80) 포트 열림" "Listen: ${LISTEN_PORTS}" \
      "HTTP 대신 HTTPS(443) 사용 또는 관리 인터페이스 비활성화" "ports=${LISTEN_PORTS}" "non_compliant"
  else
    add_finding "KISA-NET-004" "HTTP 관리 인터페이스 비활성화" "네트워크보안" "medium" \
      "HTTP 서비스 실행 중 (관리 포트 아님)" "Listen: ${LISTEN_PORTS}" \
      "HTTPS 사용 권장" "ports=${LISTEN_PORTS}" "compliant"
  fi
else
  add_finding "KISA-NET-004" "HTTP 관리 인터페이스 비활성화" "네트워크보안" "low" \
    "HTTP 서비스 비활성화" "nginx: ${HTTP_RUNNING}, apache: ${APACHE_RUNNING}" \
    "현재 설정을 유지하세요." "status=inactive" "compliant"
fi

# =============================================================================
# KISA-NET-005: HTTPS 관리 인터페이스 보안
# =============================================================================
echo "[5/15] KISA-NET-005 HTTPS 관리 인터페이스 보안..."
HTTPS_RUNNING=$(systemctl is-active nginx 2>/dev/null | head -1 || echo "inactive")
if [[ "$HTTPS_RUNNING" == "active" ]]; then
  if [[ -f /etc/nginx/conf.d/default.conf ]]; then
    SSL_CONF=$(grep -A5 -B5 "ssl" /etc/nginx/conf.d/default.conf 2>/dev/null)
    if echo "$SSL_CONF" | grep -q "ssl_protocols"; then
      SSL_PROTO=$(echo "$SSL_CONF" | grep "ssl_protocols" | head -1)
    else
      SSL_PROTO="default (TLSv1.0+)"
    fi
    if echo "$SSL_PROTO" | grep -q "TLSv1.0\|TLSv1.1"; then
      add_finding "KISA-NET-005" "HTTPS 관리 인터페이스 보안" "네트워크보안" "high" \
        "약한 TLS 프로토콜 허용" "ssl_protocols: ${SSL_PROTO}" \
        "TLSv1.2+로 업그레이드" "protocol=${SSL_PROTO}" "non_compliant"
    else
      add_finding "KISA-NET-005" "HTTPS 관리 인터페이스 보안" "네트워크보안" "low" \
        "HTTPS 보안 설정 적합" "ssl_protocols: ${SSL_PROTO}" \
        "현재 설정을 유지하세요." "protocol=${SSL_PROTO}" "compliant"
    fi
  else
    add_finding "KISA-NET-005" "HTTPS 관리 인터페이스 보안" "네트워크보안" "medium" \
      "HTTPS 활성화 but ssl_protocols 설정 없음" "nginx: active, no ssl config" \
      "ssl_protocols TLSv1.2+ 명시" "status=active" "compliant"
  fi
else
  add_finding "KISA-NET-005" "HTTPS 관리 인터페이스 보안" "네트워크보안" "manual" \
    "HTTPS 서비스 비활성화" "nginx: ${HTTPS_RUNNING}" \
    "관리 인터페이스가 필요한 경우 HTTPS 활성화" "status=inactive" "manual"
fi

# =============================================================================
# KISA-NET-006: NTP 서비스 보안 설정
# =============================================================================
echo "[6/15] KISA-NET-006 NTP 서비스 보안 설정..."
NTP_RUNNING=$(systemctl is-active ntp 2>/dev/null || echo "inactive")
CHRONY_RUNNING=$(systemctl is-active chronyd 2>/dev/null || echo "inactive")
if [[ "$NTP_RUNNING" == "active" ]]; then
  if [[ -f /etc/ntp.conf ]]; then
    NTP_SERVERS=$(grep -i "^[[:space:]]*server" /etc/ntp.conf | head -3)
    if echo "$NTP_SERVERS" | grep -q "pool\.ntp\.org\|ntp\.ubuntu\.com"; then
      add_finding "KISA-NET-006" "NTP 서비스 보안 설정" "네트워크보안" "medium" \
        "공용 NTP 서버 사용" "servers: ${NTP_SERVERS}" \
        "내부 NTP 서버 또는 인증된 NTP 서버 사용" "servers=${NTP_SERVERS}" "compliant"
    else
      add_finding "KISA-NET-006" "NTP 서비스 보안 설정" "네트워크보안" "low" \
        "비표준 NTP 서버 사용" "servers: ${NTP_SERVERS}" \
        "현재 설정을 유지하세요." "servers=${NTP_SERVERS}" "compliant"
    fi
  fi
elif [[ "$CHRONY_RUNNING" == "active" ]]; then
  add_finding "KISA-NET-006" "NTP 서비스 보안 설정" "네트워크보안" "low" \
    "Chrony NTP 서비스 활성화" "chronyd: active" \
    "현재 설정을 유지하세요." "service=chrony" "compliant"
else
  add_finding "KISA-NET-006" "NTP 서비스 보안 설정" "네트워크보안" "manual" \
    "NTP 서비스 비활성화" "ntp: ${NTP_RUNNING}, chrony: ${CHRONY_RUNNING}" \
    "시간 동기화 필요한 경우 NTP 서비스 활성화" "status=inactive" "manual"
fi

# =============================================================================
# KISA-NET-007: DNS Zone Transfer 제한
# =============================================================================
echo "[7/15] KISA-NET-007 DNS Zone Transfer 제한..."
BIND_RUNNING=$(systemctl is-active bind9 2>/dev/null || echo "inactive")
if [[ "$BIND_RUNNING" == "active" ]]; then
  if [[ -f /etc/bind/named.conf.options ]]; then
    ALLOW_TRANSFER=$(grep -i "^[[:space:]]*allow-transfer" /etc/bind/named.conf.options | head -1)
    if echo "$ALLOW_TRANSFER" | grep -q "none\;"; then
      add_finding "KISA-NET-007" "DNS Zone Transfer 제한" "네트워크보안" "low" \
        "DNS Zone Transfer 제한 적용" "allow-transfer: none" \
        "현재 설정을 유지하세요." "transfer=restricted" "compliant"
    else
      add_finding "KISA-NET-007" "DNS Zone Transfer 제한" "네트워크보안" "high" \
        "DNS Zone Transfer 허용" "allow-transfer: ${ALLOW_TRANSFER}" \
        "allow-transfer none; 설정" "transfer=${ALLOW_TRANSFER}" "non_compliant"
    fi
  else
    add_finding "KISA-NET-007" "DNS Zone Transfer 제한" "네트워크보안" "high" \
      "BIND 설정 파일 없음" "named.conf.options missing" \
      "기본 설정 확인 및 allow-transfer none 설정" "config=missing" "non_compliant"
  fi
else
  add_finding "KISA-NET-007" "DNS Zone Transfer 제한" "네트워크보안" "manual" \
    "BIND DNS 서비스 비활성화" "bind9: ${BIND_RUNNING}" \
    "DNS 서비스 필요한 경우 Zone Transfer 제한 설정" "status=inactive" "manual"
fi

# =============================================================================
# KISA-NET-008: 불필요한 RPC 서비스 비활성화
# =============================================================================
echo "[8/15] KISA-NET-008 불필요한 RPC 서비스 비활성화..."
RPCINFO_RUNNING=$(rpcinfo -p 2>/dev/null | wc -l)
if [[ "$RPCINFO_RUNNING" -gt 0 ]]; then
  RPC_SERVICES=$(rpcinfo -p | grep -E "(mountd|nfsd|ypserv|rusersd|rwalld| sprayd)" | wc -l)
  if [[ "$RPC_SERVICES" -gt 0 ]]; then
    add_finding "KISA-NET-008" "불필요한 RPC 서비스 비활성화" "네트워크보안" "high" \
      "RPC 서비스 활성화" "${RPC_SERVICES}개 RPC 서비스 실행 중" \
      "rpcbind 제외한 RPC 서비스 비활성화" "services=${RPC_SERVICES}" "non_compliant"
  else
    add_finding "KISA-NET-008" "불필요한 RPC 서비스 비활성화" "네트워크보안" "low" \
      "RPC 서비스 관리 적합" "${RPCINFO_RUNNING}개 RPC 서비스, 위험 서비스 없음" \
      "현재 설정을 유지하세요." "services=${RPCINFO_RUNNING}" "compliant"
  fi
else
  add_finding "KISA-NET-008" "불필요한 RPC 서비스 비활성화" "네트워크보안" "low" \
    "RPC 서비스 비활성화" "rpcinfo: no services" \
    "현재 설정을 유지하세요." "status=inactive" "compliant"
fi

# =============================================================================
# KISA-NET-009: NFS 서비스 비활성화
# =============================================================================
echo "[9/15] KISA-NET-009 NFS 서비스 비활성화..."
NFS_RUNNING=$(systemctl is-active nfs-server 2>/dev/null || echo "inactive")
if [[ "$NFS_RUNNING" == "active" ]]; then
  NFS_EXPORTS=$(cat /etc/exports 2>/dev/null | grep -v "^#" | wc -l)
  if [[ "$NFS_EXPORTS" -gt 0 ]]; then
    add_finding "KISA-NET-009" "NFS 서비스 비활성화" "네트워크보안" "critical" \
      "NFS 서비스 활성화 및 공유 중" "${NFS_EXPORTS}개 디렉토리 공유" \
      "NFS 서비스 비활성화 또는 접근 제어 설정" "exports=${NFS_EXPORTS}" "non_compliant"
  else
    add_finding "KISA-NET-009" "NFS 서비스 비활성화" "네트워크보안" "high" \
      "NFS 서비스 실행 중 but 공유 없음" "nfs-server: active, no exports" \
      "NFS 서비스 비활성화" "status=active" "non_compliant"
  fi
else
  add_finding "KISA-NET-009" "NFS 서비스 비활성화" "네트워크보안" "low" \
    "NFS 서비스 비활성화" "nfs-server: ${NFS_RUNNING}" \
    "현재 설정을 유지하세요." "status=inactive" "compliant"
fi

# =============================================================================
# KISA-NET-010: r-command 비활성화 (rsh/rlogin/rcp)
# =============================================================================
echo "[10/15] KISA-NET-010 r-command 비활성화..."
RSH_RUNNING=$(systemctl is-active rsh-server 2>/dev/null || echo "inactive")
RLOGIN_RUNNING=$(systemctl is-active rlogin-server 2>/dev/null || echo "inactive")
if [[ "$RSH_RUNNING" == "active" || "$RLOGIN_RUNNING" == "active" ]]; then
  add_finding "KISA-NET-010" "r-command 비활성화" "네트워크보안" "critical" \
    "r-command 서비스 활성화" "rsh: ${RSH_RUNNING}, rlogin: ${RLOGIN_RUNNING}" \
    "rsh-server, rlogin-server 비활성화 및 SSH 사용" "services=${RSH_RUNNING},${RLOGIN_RUNNING}" "non_compliant"
else
  add_finding "KISA-NET-010" "r-command 비활성화" "네트워크보안" "low" \
    "r-command 서비스 비활성화" "rsh: ${RSH_RUNNING}, rlogin: ${RLOGIN_RUNNING}" \
    "현재 설정을 유지하세요." "status=inactive" "compliant"
fi

# =============================================================================
# KISA-NET-011: IP Forwarding 설정 (라우터/게이트웨이)
# =============================================================================
echo "[11/15] KISA-NET-011 IP Forwarding 설정..."
IP_FORWARD=$(cat /proc/sys/net/ipv4/ip_forward 2>/dev/null || echo "0")
if [[ "$OS_ID" == "unknown" ]]; then
  add_finding "KISA-NET-011" "IP Forwarding 설정" "네트워크보안" "manual" \
    "Unknown OS - 수동 확인 필요" "OS: ${OS_ID}" \
    "라우터/게이트웨이인 경우 ip_forward=1, 아닌 경우 0 확인" "os=${OS_ID}" "manual"
else
  if [[ "$IP_FORWARD" == "1" ]]; then
    add_finding "KISA-NET-011" "IP Forwarding 설정" "네트워크보안" "medium" \
      "IP Forwarding 활성화" "net.ipv4.ip_forward=${IP_FORWARD}" \
      "라우터/게이트웨이인 경우 적합, 워크스테이션인면 비활성화 필요" "forward=${IP_FORWARD}" "compliant"
  else
    add_finding "KISA-NET-011" "IP Forwarding 설정" "네트워크보안" "low" \
      "IP Forwarding 비활성화" "net.ipv4.ip_forward=${IP_FORWARD}" \
      "워크스테이션인 경우 적합" "forward=${IP_FORWARD}" "compliant"
  fi
fi

# =============================================================================
# KISA-NET-012: ICMP Redirect 비활성화
# =============================================================================
echo "[12/15] KISA-NET-012 ICMP Redirect 비활성화..."
ICMP_REDIRECT=$(sysctl net.ipv4.conf.all.accept_redirects 2>/dev/null | awk '{print $3}' || echo "1")
if [[ "$ICMP_REDIRECT" == "0" ]]; then
  add_finding "KISA-NET-012" "ICMP Redirect 비활성화" "네트워크보안" "low" \
    "ICMP Redirect 비활성화" "net.ipv4.conf.all.accept_redirects=0" \
    "현재 설정을 유지하세요." "redirect=disabled" "compliant"
else
  add_finding "KISA-NET-012" "ICMP Redirect 비활성화" "네트워크보안" "high" \
    "ICMP Redirect 허용" "net.ipv4.conf.all.accept_redirects=${ICMP_REDIRECT}" \
    "sysctl -w net.ipv4.conf.all.accept_redirects=0" "redirect=enabled" "non_compliant"
fi

# =============================================================================
# KISA-NET-013: Source Routing 비활성화
# =============================================================================
echo "[13/15] KISA-NET-013 Source Routing 비활성화..."
SOURCE_ROUTE=$(sysctl net.ipv4.conf.all.accept_source_route 2>/dev/null | awk '{print $3}' || echo "1")
if [[ "$SOURCE_ROUTE" == "0" ]]; then
  add_finding "KISA-NET-013" "Source Routing 비활성화" "네트워크보안" "low" \
    "Source Routing 비활성화" "net.ipv4.conf.all.accept_source_route=0" \
    "현재 설정을 유지하세요." "source_route=disabled" "compliant"
else
  add_finding "KISA-NET-013" "Source Routing 비활성화" "네트워크보안" "high" \
    "Source Routing 허용" "net.ipv4.conf.all.accept_source_route=${SOURCE_ROUTE}" \
    "sysctl -w net.ipv4.conf.all.accept_source_route=0" "source_route=enabled" "non_compliant"
fi

# =============================================================================
# KISA-NET-014: TCP SYN Cookie 활성화
# =============================================================================
echo "[14/15] KISA-NET-014 TCP SYN Cookie 활성화..."
SYN_COOKIE=$(sysctl net.ipv4.tcp_syncookies 2>/dev/null | awk '{print $3}' || echo "1")
if [[ "$SYN_COOKIE" == "1" ]]; then
  add_finding "KISA-NET-014" "TCP SYN Cookie 활성화" "네트워크보안" "low" \
    "TCP SYN Cookie 활성화" "net.ipv4.tcp_syncookies=1" \
    "현재 설정을 유지하세요." "syncookie=enabled" "compliant"
else
  add_finding "KISA-NET-014" "TCP SYN Cookie 활성화" "네트워크보안" "high" \
    "TCP SYN Cookie 비활성화" "net.ipv4.tcp_syncookies=${SYN_COOKIE}" \
    "sysctl -w net.ipv4.tcp_syncookies=1" "syncookie=disabled" "non_compliant"
fi

# =============================================================================
# KISA-NET-015: 네트워크 장비 AAA (TACACS+/RADIUS)
# =============================================================================
echo "[15/15] KISA-NET-015 네트워크 장비 AAA..."
TACACS_CONF="/etc/tacacs+/tacacs.conf"
RADIUS_CONF="/etc/raddb/radius.conf"
if [[ -f "$TACACS_CONF" ]]; then
  add_finding "KISA-NET-015" "네트워크 장비 AAA" "네트워크보안" "low" \
    "TACACS+ AAA 설정" "file: ${TACACS_CONF}" \
    "현재 설정을 유지하세요." "service=tacacs+" "compliant"
elif [[ -f "$RADIUS_CONF" ]]; then
  add_finding "KISA-NET-015" "네트워크 장비 AAA" "네트워크보안" "low" \
    "RADIUS AAA 설정" "file: ${RADIUS_CONF}" \
    "현재 설정을 유지하세요." "service=radius" "compliant"
else
  add_finding "KISA-NET-015" "네트워크 장비 AAA" "네트워크보안" "manual" \
    "AAA 서비스 미설치" "tacacs+: missing, radius: missing" \
    "TACACS+ 또는 RADIUS 설치 후 인증 구성" "service=none" "manual"
fi

# ── JSON 출력 ─────────────────────────────────────────────────
JSON_OUTPUT=$(cat <<EOF
{
  "target": "${TARGET}",
  "timestamp": "${TIMESTAMP}",
  "scanId": "${SCAN_ID}",
  "script": "kisa-network.sh",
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
echo "✅ KISA Network Diagnostic Complete"
echo "📊 Summary: CRITICAL=${CRITICAL}, HIGH=${HIGH}, MEDIUM=${MEDIUM}, LOW=${LOW}"
echo "📄 Output: ${OUTPUT_FILE}"
echo ""