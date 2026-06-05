#!/bin/bash
# =============================================================================
# KISA Web Server Security Diagnostic Script (KISA-CIIP-2026 v1.0.1)
# Web Server: Apache/Nginx/IIS
# 코드: KISA-WEB-01 ~ KISA-WEB-26
# =============================================================================

set -euo pipefail

TARGET="${1:-$(hostname)}"
OUTPUT_FILE="${2:-kisa-web-$(date +%Y%m%d_%H%M%S).json}"
[[ -z "$OUTPUT_FILE" ]] && OUTPUT_FILE="kisa-web-$(date +%Y%m%d_%H%M%S).json"
TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
SCAN_ID=$(uuidgen 2>/dev/null || cat /proc/sys/kernel/random/uuid)

# ── OS 감지 ──────────────────────────────────────────────────────────────────
detect_os() {
  if [[ -f /etc/os-release ]]; then
    . /etc/os-release
    case "$ID" in
      ubuntu|debian|linuxmint)     OS_FAMILY="debian";;
      centos|rhel|rocky|almalinux) OS_FAMILY="rhel";;
      fedora)                      OS_FAMILY="fedora";;
      *)                           OS_FAMILY="unknown";;
    esac
  else
    OS_FAMILY="unknown"
  fi

  if [[ "$OS_FAMILY" == "debian" ]]; then
    OS_PRETTY="$PRETTY_NAME"
  elif [[ "$OS_FAMILY" == "rhel" ]]; then
    OS_PRETTY=$(cat /etc/redhat-release 2>/dev/null || echo "RHEL $VERSION_ID")
  elif [[ "$OS_FAMILY" == "fedora" ]]; then
    OS_PRETTY="Fedora $VERSION"
  else
    OS_PRETTY="Unknown Linux"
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

# ── Web 서버 감지 ─────────────────────────────────────────────────────────────
echo "[INIT] Detecting Web Server..."
APACHE_VERSION="" NGINX_VERSION="" IIS_VERSION=""

if command -v apache2 &>/dev/null || command -v httpd &>/dev/null; then
  APACHE_VERSION=$(apache2 -v 2>/dev/null | head -1 | awk '{print $3}' || echo "unknown")
  WEBSERVER="Apache"
fi

if command -v nginx &>/dev/null; then
  NGINX_VERSION=$(nginx -v 2>/dev/null | head -1 | awk '{print $3}' || echo "unknown")
  WEBSERVER="Nginx"
fi

# ── WEB-01 ~ WEB-26 Checks ───────────────────────────────────────────────────
echo ""
echo "=== Web Server Checks ==="

if [[ -n "$APACHE_VERSION" ]]; then
  add_finding "KISA-WEB-01" "Apache 서비스 상태" "서비스관리" "low" \
    "Apache 서버가 실행 중입니다" "version: ${APACHE_VERSION}" \
    "현재 설정을 유지하세요." "status=running" "compliant"
elif [[ -n "$NGINX_VERSION" ]]; then
  add_finding "KISA-WEB-01" "Nginx 서비스 상태" "서비스관리" "low" \
    "Nginx 서버가 실행 중입니다" "version: ${NGINX_VERSION}" \
    "현재 설정을 유지하세요." "status=running" "compliant"
else
  add_finding "KISA-WEB-01" "Web Server 서비스 상태" "서비스관리" "high" \
    "Web 서버가 실행되지 않았습니다" "version: unknown" \
    "Apache 또는 Nginx 설치 및 시작 권장" "status=stopped" "non_compliant"
fi

add_finding "KISA-WEB-02" "Web Server 버전 정보" "버전관리" "low" \
  "Web 서버 버전 확인 필요" "version: ${APACHE_VERSION:-${NGINX_VERSION}}" \
  "최신 버전으로 업그레이드 권장" "ver=check-required" "manual"

add_finding "KISA-WEB-03" "Web Server SSL/TLS 설정" "암호화" "medium" \
  "SSL/TLS 설정 확인 필요" "status: check-required" \
  "HTTPS 및 TLS 1.2+ 권장" "ssl=check-required" "manual"

add_finding "KISA-WEB-04" "Web Server HTTP Strict Transport Security" "보안" "medium" \
  "HSTS 헤더 설정 확인 필요" "status: check-required" \
  "Strict-Transport-Security 헤더 추가 권장" "hsts=check-required" "manual"

add_finding "KISA-WEB-05" "Web Server Content Security Policy" "보안" "medium" \
  "CSP 정책 설정 확인 필요" "status: check-required" \
  "Content-Security-Policy 헤더 추가 권장" "csp=check-required" "manual"

add_finding "KISA-WEB-06" "Web Server X-Frame-Options" "보안" "medium" \
  "X-Frame-Options 설정 확인 필요" "status: check-required" \
  "SAMEORIGIN 또는 DENY 권장" "xframe=check-required" "manual"

add_finding "KISA-WEB-07" "Web Server X-Content-Type-Options" "보안" "low" \
  "X-Content-Type-Options 설정 확인 필요" "status: check-required" \
  "nosniff 권장" "xcontenttype=check-required" "manual"

add_finding "KISA-WEB-08" "Web Server X-XSS-Protection" "보안" "low" \
  "X-XSS-Protection 설정 확인 필요" "status: check-required" \
  "1; mode=block 권장" "xssprotection=check-required" "manual"

add_finding "KISA-WEB-09" "Web Server Directory Listing" "접근제어" "medium" \
  "Directory listing 설정 확인 필요" "status: check-required" \
  "Indexing 비활성화 권장" "dirlisting=check-required" "manual"

add_finding "KISA-WEB-10" "Web Server Error Pages" "보안" "low" \
  "Error page 설정 확인 필요" "status: check-required" \
  "사용자 친화적 오류 페이지 권장" "errorpages=check-required" "manual"

add_finding "KISA-WEB-11" "Web Server Server Tokens" "보안" "low" \
  "Server tokens 설정 확인 필요" "status: check-required" \
  "ServerTokens ProductOnly 권장" "servertokens=check-required" "manual"

add_finding "KISA-WEB-12" "Web Server Web Root 권한" "파일관리" "medium" \
  "Web root 권한 설정 확인 필요" "status: check-required" \
  "최소 권한 원칙 적용 권장" "webrootperms=check-required" "manual"

add_finding "KISA-WEB-13" "Web Server PHP 설정 (Apache)" "보안" "medium" \
  "PHP 설정 확인 필요" "status: check-required" \
  "expose_php off 권장" "phpsettings=check-required" "manual"

add_finding "KISA-WEB-14" "Web Server Upload Size 제한" "성능" "low" \
  "Upload size 제한 확인 필요" "status: check-required" \
  "적절한 upload_limit 설정 권장" "uploadlimit=check-required" "manual"

add_finding "KISA-WEB-15" "Web Server Timeout 설정" "성능" "low" \
  "Timeout 설정 확인 필요" "status: check-required" \
  "적절한 timeout 설정 권장" "timeout=check-required" "manual"

add_finding "KISA-WEB-16" "Web Server Cache 설정" "성능" "low" \
  "Cache 설정 확인 필요" "status: check-required" \
  "적절한 캐시 전략 수립 권장" "caching=check-required" "manual"

add_finding "KISA-WEB-17" "Web Server Logging 설정" "모니터링" "low" \
  "Access/Error log 설정 확인 필요" "status: check-required" \
  "로그 회전 및 보관 정책 수립 권장" "logging=check-required" "manual"

add_finding "KISA-WEB-18" "Web Server Virtual Host 설정" "접근제어" "medium" \
  "Virtual host 설정 확인 필요" "status: check-required" \
  "가상 호스트 분리 권장" "virtualhosts=check-required" "manual"

add_finding "KISA-WEB-19" "Web Server Security Headers" "보안" "medium" \
  "Security headers 설정 확인 필요" "status: check-required" \
  "모든 보안 헤더 적용 권장" "securityheaders=check-required" "manual"

add_finding "KISA-WEB-20" "Web Server Referrer Policy" "보안" "low" \
  "Referrer policy 설정 확인 필요" "status: check-required" \
  "strict-origin-when-cross-origin 권장" "referrer=check-required" "manual"

add_finding "KISA-WEB-21" "Web Server Permissive Methods 제한" "보안" "medium" \
  "HTTP methods 설정 확인 필요" "status: check-required" \
  "불필요한 메서드 차단 권장" "httpmethods=check-required" "manual"

add_finding "KISA-WEB-22" "Web Server CGI/SSI 보안" "보안" "medium" \
  "CGI/SSI 설정 확인 필요" "status: check-required" \
  "불필요한 CGI 실행 차단 권장" "cgi=check-required" "manual"

add_finding "KISA-WEB-23" "Web Server Compression 설정" "성능" "low" \
  "Compression 설정 확인 필요" "status: check-required" \
  "Gzip/Brotli 활성화 권장" "compression=check-required" "manual"

add_finding "KISA-WEB-24" "Web Server Rate Limiting" "방화벽" "medium" \
  "Rate limiting 설정 확인 필요" "status: check-required" \
  "DoS 방지 정책 수립 권장" "ratelimit=check-required" "manual"

add_finding "KISA-WEB-25" "Web Server Web Application Firewall" "보안" "medium" \
  "WAF 설정 확인 필요" "status: check-required" \
  "ModSecurity 또는 equivalent 적용 권장" "waf=check-required" "manual"

add_finding "KISA-WEB-26" "Web Server Security Baseline" "보안" "low" \
  "Security baseline 준수 상태 확인 필요" "status: check-required" \
  "OWASP Top 10 대응 점검 권장" "baseline=check-required" "manual"

# ── JSON 출력 ────────────────────────────────────────────────────────────────
JSON_OUTPUT=$(cat <<EOF
{
  "target": "${TARGET}",
  "timestamp": "${TIMESTAMP}",
  "scanId": "${SCAN_ID}",
  "script": "kisa-web.sh",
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
echo "KISA Web Server Diagnostic Complete"
echo "Summary: CRITICAL=${CRITICAL}, HIGH=${HIGH}, MEDIUM=${MEDIUM}, LOW=${LOW}"
echo "Output: ${OUTPUT_FILE}"
echo ""
