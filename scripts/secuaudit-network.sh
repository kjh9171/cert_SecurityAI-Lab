#!/bin/bash
# SecuAudit Network Device Diagnostic Script v1.5
# Checks: Network Configuration, Firewall Rules, DNS Security, etc.

OUTPUT_FILE="secuaudit-network-$(date +%Y%m%d_%H%M%S).json"
TARGET=$(hostname)
TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%SZ")

CRITICAL=0; HIGH=0; MEDIUM=0; LOW=0
FINDINGS="[]"

add_finding() {
  local severity="$1" category="$2" title="$3" desc="$4" rec="$5" status="$6"
  FINDINGS=$(echo "$FINDINGS" | jq --arg sev "$severity" --arg cat "$category" --arg title "$title" --arg desc "$desc" --arg rec "$rec" --arg status "$status" \
    '. + [{"severity": $sev, "category": $cat, "title": $title, "description": $desc, "recommendation": $rec, "status": $status}]')
  case "$severity" in critical) CRITICAL=$((CRITICAL+1));; high) HIGH=$((HIGH+1));; medium) MEDIUM=$((MEDIUM+1));; low) LOW=$((LOW+1));; esac
}

# 1. Network Interface Configuration
IFACES=$(ip -o link show 2>/dev/null | grep -v "lo:" | wc -l)
if [ "$IFACES" -gt 0 ]; then
  add_finding "low" "network_security" "네트워크 인터페이스 확인" "활성 인터페이스: ${IFACES}개" "불필요한 인터페이스는 비활성화하세요." "compliant"
else
  add_finding "medium" "network_security" "네트워크 인터페이스 확인 불가" "인터페이스 정보를 가져올 수 없습니다." "네트워크 설정을 확인하세요." "non_compliant"
fi

# 2. IP Forwarding
IP_FWD=$(cat /proc/sys/net/ipv4/ip_forward 2>/dev/null)
if [ "$IP_FWD" = "1" ]; then
  add_finding "high" "network_security" "IP 포워딩 활성화" "라우터/게이트웨이가 아닌 경우 IP 포워딩을 비활성화하세요." "sysctl -w net.ipv4.ip_forward=0" "non_compliant"
else
  add_finding "low" "network_security" "IP 포워딩 비활성화" "IP 포워딩이 비활성화되어 있습니다." "현재 설정을 유지하세요." "compliant"
fi

# 3. SYN Flood Protection
SYN_COOKIES=$(cat /proc/sys/net/ipv4/tcp_syncookies 2>/dev/null)
if [ "$SYN_COOKIES" != "1" ]; then
  add_finding "high" "network_security" "SYN 쿠키 비활성화" "SYN Flood 공격에 취약합니다." "sysctl -w net.ipv4.tcp_syncookies=1" "non_compliant"
else
  add_finding "low" "network_security" "SYN 쿠키 활성화" "SYN Flood 보호가 활성화되어 있습니다." "현재 설정을 유지하세요." "compliant"
fi

# 4. ICMP Redirect
ICMP_REDIRECT=$(cat /proc/sys/net/ipv4/conf/all/accept_redirects 2>/dev/null)
if [ "$ICMP_REDIRECT" = "1" ]; then
  add_finding "medium" "network_security" "ICMP 리디렉션 허용" "ICMP 리디렉션 공격에 취약할 수 있습니다." "sysctl -w net.ipv4.conf.all.accept_redirects=0" "non_compliant"
else
  add_finding "low" "network_security" "ICMP 리디렉션 차단" "ICMP 리디렉션이 차단되어 있습니다." "현재 설정을 유지하세요." "compliant"
fi

# 5. DNS Configuration
if [ -f /etc/resolv.conf ]; then
  DNS_COUNT=$(grep -c "^nameserver" /etc/resolv.conf 2>/dev/null)
  if [ "$DNS_COUNT" -lt 2 ]; then
    add_finding "medium" "network_security" "DNS 서버 단일 구성" "DNS 서버가 ${DNS_COUNT}개만 설정되어 있습니다." "2개 이상의 DNS 서버를 설정하세요." "non_compliant"
  else
    add_finding "low" "network_security" "DNS 서버 다중 구성" "DNS 서버가 ${DNS_COUNT}개 설정되어 있습니다." "현재 설정을 유지하세요." "compliant"
  fi
fi

TOTAL=$((CRITICAL + HIGH + MEDIUM + LOW))
SCORE=$(( TOTAL > 0 ? (LOW * 100 + MEDIUM * 75 + HIGH * 50) / TOTAL : 0 ))

jq -n --arg target "$TARGET" --arg timestamp "$TIMESTAMP" --argjson score "$SCORE" \
  --argjson critical "$CRITICAL" --argjson high "$HIGH" --argjson medium "$MEDIUM" --argjson low "$LOW" \
  --argjson findings "$FINDINGS" \
  '{target:$target,timestamp:$timestamp,script:"secuaudit-network.sh v1.5",summary:{score:$score,critical:$critical,high:$high,medium:$medium,low:$low,total:($critical+$high+$medium+$low)},findings:$findings}' > "$OUTPUT_FILE"

echo "✅ 진단 완료: $OUTPUT_FILE"
echo "📊 점수: $SCORE점 (치명:$CRITICAL, 높음:$HIGH, 보통:$MEDIUM, 낮음:$LOW)"
