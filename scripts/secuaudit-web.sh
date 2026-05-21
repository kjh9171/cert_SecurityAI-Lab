#!/bin/bash
# SecuAudit Web Server Diagnostic Script v1.8
# Checks: HTTP Headers, SSL/TLS, Directory Listing, Server Version

OUTPUT_FILE="secuaudit-web-$(date +%Y%m%d_%H%M%S).json"
TARGET=$(hostname)
TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
CRITICAL=0; HIGH=0; MEDIUM=0; LOW=0; FINDINGS="[]"

add_finding() {
  local severity="$1" category="$2" title="$3" desc="$4" rec="$5" status="$6"
  FINDINGS=$(echo "$FINDINGS" | jq --arg sev "$severity" --arg cat "$category" --arg title "$title" --arg desc "$desc" --arg rec "$rec" --arg status "$status" \
    '. + [{"severity": $sev, "category": $cat, "title": $title, "description": $desc, "recommendation": $rec, "status": $status}]')
  case "$severity" in critical) CRITICAL=$((CRITICAL+1));; high) HIGH=$((HIGH+1));; medium) MEDIUM=$((MEDIUM+1));; low) LOW=$((LOW+1));; esac
}

# 1. Apache Check
if command -v apache2 &> /dev/null || command -v httpd &> /dev/null; then
  APACHE_CONF=$(apache2 -V 2>/dev/null | grep SERVER_CONFIG_FILE | cut -d'"' -f2 || httpd -V 2>/dev/null | grep SERVER_CONFIG_FILE | cut -d'"' -f2)
  if [ -n "$APACHE_CONF" ] && [ -f "$APACHE_CONF" ]; then
    if grep -qi "ServerTokens" "$APACHE_CONF" 2>/dev/null; then
      SERVER_TOKENS=$(grep -i "^ServerTokens" "$APACHE_CONF" | awk '{print $2}')
      if [ "$SERVER_TOKENS" != "Prod" ]; then
        add_finding "medium" "system_hardening" "Apache 서버 정보 노출" "ServerTokens가 ${SERVER_TOKENS}으로 설정되어 있습니다." "ServerTokens Prod로 설정하세요." "non_compliant"
      else
        add_finding "low" "system_hardening" "Apache 서버 정보 최소화" "ServerTokens가 Prod로 설정되어 있습니다." "현재 설정을 유지하세요." "compliant"
      fi
    fi
  fi
fi

# 2. Nginx Check
if command -v nginx &> /dev/null; then
  NGINX_CONF=$(nginx -V 2>&1 | grep -o 'conf-path=[^ ]*' | cut -d= -f2)
  if [ -n "$NGINX_CONF" ] && [ -f "$NGINX_CONF" ]; then
    if grep -q "server_tokens" "$NGINX_CONF" 2>/dev/null; then
      add_finding "low" "system_hardening" "Nginx 서버 버전 설정 존재" "server_tokens 설정이 존재합니다." "server_tokens off로 설정하세요." "compliant"
    else
      add_finding "medium" "system_hardening" "Nginx server_tokens 설정 없음" "서버 버전 노출이 기본값입니다." "server_tokens off를 추가하세요." "non_compliant"
    fi
  fi
fi

# 3. SSL/TLS Check
if command -v openssl &> /dev/null; then
  SSL_V2=$(openssl s_client -connect localhost:443 -ssl2 2>&1 | grep -c "CONNECTED" || true)
  if [ "$SSL_V2" -gt 0 ]; then
    add_finding "critical" "network_security" "SSLv2 프로토콜 지원" "구형 SSLv2 프로토콜이 활성화되어 있습니다." "SSLv2를 비활성화하세요." "non_compliant"
  else
    add_finding "low" "network_security" "SSLv2 비활성화" "SSLv2 프로토콜이 비활성화되어 있습니다." "현재 설정을 유지하세요." "compliant"
  fi
fi

# 4. Directory Listing
if [ -d /var/www/html ]; then
  if find /var/www/html -name ".htaccess" 2>/dev/null | xargs grep -l "Options.*Indexes" 2>/dev/null | grep -q .; then
    add_finding "high" "access_control" "디렉토리 리스팅 활성화" ".htaccess에서 디렉토리 리스팅이 허용되어 있습니다." "Options -Indexes로 설정하세요." "non_compliant"
  else
    add_finding "low" "access_control" "디렉토리 리스팅 비활성화" "디렉토리 리스팅이 비활성화되어 있습니다." "현재 설정을 유지하세요." "compliant"
  fi
fi

# 5. HTTP Security Headers
if command -v curl &> /dev/null; then
  HEADERS=$(curl -sI http://localhost 2>/dev/null)
  if ! echo "$HEADERS" | grep -qi "X-Frame-Options"; then
    add_finding "medium" "network_security" "X-Frame-Options 헤더 누락" "클릭재킹 방지를 위한 헤더가 없습니다." "X-Frame-Options DENY를 설정하세요." "non_compliant"
  else
    add_finding "low" "network_security" "X-Frame-Options 헤더 설정" "클릭재킹 방지 헤더가 설정되어 있습니다." "현재 설정을 유지하세요." "compliant"
  fi
fi

TOTAL=$((CRITICAL + HIGH + MEDIUM + LOW))
SCORE=$(( TOTAL > 0 ? (LOW * 100 + MEDIUM * 75 + HIGH * 50) / TOTAL : 0 ))

jq -n --arg target "$TARGET" --arg timestamp "$TIMESTAMP" --argjson score "$SCORE" \
  --argjson critical "$CRITICAL" --argjson high "$HIGH" --argjson medium "$MEDIUM" --argjson low "$LOW" \
  --argjson findings "$FINDINGS" \
  '{target:$target,timestamp:$timestamp,script:"secuaudit-web.sh v1.8",summary:{score:$score,critical:$critical,high:$high,medium:$medium,low:$low,total:($critical+$high+$medium+$low)},findings:$findings}' > "$OUTPUT_FILE"

echo "✅ 진단 완료: $OUTPUT_FILE"
echo "📊 점수: $SCORE점 (치명:$CRITICAL, 높음:$HIGH, 보통:$MEDIUM, 낮음:$LOW)"
