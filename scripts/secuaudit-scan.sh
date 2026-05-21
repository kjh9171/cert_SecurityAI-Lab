#!/bin/bash
# CERT SecuAudit 보안 진단 스크립트 v1.0
# 사용법: chmod +x secuaudit-scan.sh && ./secuaudit-scan.sh [대상 도메인/IP]
# 출력: secuaudit-result-YYYYMMDD.json

set -e

TARGET="${1:-localhost}"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
OUTPUT_FILE="secuaudit-result-${TIMESTAMP}.json"

echo "🔒 CERT SecuAudit 보안 진단 스크립트 v1.0"
echo "🎯 대상: ${TARGET}"
echo "📅 일시: $(date)"
echo ""

# 초기화
CRITICAL=0
HIGH=0
MEDIUM=0
LOW=0
SCORE=100
FINDINGS="[]"

# 1. 포트 스캔 (nmap이 설치된 경우)
echo "[1/6] 포트 스캔 중..."
if command -v nmap &> /dev/null; then
    OPEN_PORTS=$(nmap -p 1-1000 --open -T4 "${TARGET}" 2>/dev/null | grep -E "^[0-9]+" | awk '{print $1}' | head -20 || echo "")
    if [ -n "${OPEN_PORTS}" ]; then
        echo "  발견된 개방 포트: ${OPEN_PORTS}"
    else
        echo "  개방된 포트 없음 (또는 스캔 불가)"
    fi
else
    echo "  nmap이 설치되어 있지 않습니다. 포트 스캔을 건너뜁니다."
    echo "  설치: brew install nmap (macOS) / apt install nmap (Ubuntu)"
fi

# 2. SSL/TLS 확인
echo "[2/6] SSL/TLS 확인 중..."
SSL_STATUS="unknown"
if command -v openssl &> /dev/null; then
    SSL_CHECK=$(echo | openssl s_client -connect "${TARGET}:443" -servername "${TARGET}" 2>/dev/null | openssl x509 -noout -dates 2>/dev/null || echo "")
    if [ -n "${SSL_CHECK}" ]; then
        SSL_STATUS="valid"
        echo "  SSL 인증서: 유효함"
    else
        SSL_STATUS="invalid"
        echo "  SSL 인증서: 없음 또는 만료됨"
        CRITICAL=$((CRITICAL + 1))
        SCORE=$((SCORE - 15))
    fi
else
    echo "  openssl 확인 불가"
fi

# 3. HTTP 보안 헤더 확인
echo "[3/6] HTTP 보안 헤더 확인 중..."
if command -v curl &> /dev/null; then
    HEADERS=$(curl -sI "https://${TARGET}" 2>/dev/null || curl -sI "http://${TARGET}" 2>/dev/null || echo "")
    
    MISSING_HEADERS=""
    if ! echo "${HEADERS}" | grep -qi "strict-transport-security"; then
        MISSING_HEADERS="${MISSING_HEADERS}HSTS,"
        MEDIUM=$((MEDIUM + 1))
        SCORE=$((SCORE - 5))
    fi
    if ! echo "${HEADERS}" | grep -qi "x-content-type-options"; then
        MISSING_HEADERS="${MISSING_HEADERS}X-Content-Type-Options,"
        LOW=$((LOW + 1))
        SCORE=$((SCORE - 3))
    fi
    if ! echo "${HEADERS}" | grep -qi "x-frame-options"; then
        MISSING_HEADERS="${MISSING_HEADERS}X-Frame-Options,"
        LOW=$((LOW + 1))
        SCORE=$((SCORE - 3))
    fi
    if ! echo "${HEADERS}" | grep -qi "content-security-policy"; then
        MISSING_HEADERS="${MISSING_HEADERS}CSP,"
        MEDIUM=$((MEDIUM + 1))
        SCORE=$((SCORE - 5))
    fi
    
    if [ -n "${MISSING_HEADERS}" ]; then
        echo "  누락된 보안 헤더: ${MISSING_HEADERS%,}"
    else
        echo "  모든 주요 보안 헤더 설정됨"
    fi
else
    echo "  curl 확인 불가"
fi

# 4. DNS 확인
echo "[4/6] DNS 레코드 확인 중..."
if command -v dig &> /dev/null; then
    DNS_A=$(dig +short "${TARGET}" A 2>/dev/null | head -5 || echo "")
    DNS_MX=$(dig +short "${TARGET}" MX 2>/dev/null | head -5 || echo "")
    echo "  A 레코드: ${DNS_A:-없음}"
    echo "  MX 레코드: ${DNS_MX:-없음}"
else
    echo "  dig 확인 불가"
fi

# 5. 일반 보안 체크리스트
echo "[5/6] 보안 체크리스트 평가 중..."

# 기본 포트 체크 (22, 21, 23, 3306, 5432)
for port in 22 21 23 3306 5432; do
    if command -v nc &> /dev/null; then
        if nc -z -w2 "${TARGET}" "${port}" 2>/dev/null; then
            case "${port}" in
                22) echo "  SSH 포트(${port}) 개방 - 적절히 설정되어 있는지 확인"; LOW=$((LOW + 1)); SCORE=$((SCORE - 2)) ;;
                21) echo "  FTP 포트(${port}) 개방 - SFTP 사용 권장"; HIGH=$((HIGH + 1)); SCORE=$((SCORE - 10)) ;;
                23) echo "  Telnet 포트(${port}) 개방 - 즉시 차단 권장"; CRITICAL=$((CRITICAL + 1)); SCORE=$((SCORE - 15)) ;;
                3306) echo "  MySQL 포트(${port}) 개방 - 외부 접근 차단 권장"; HIGH=$((HIGH + 1)); SCORE=$((SCORE - 10)) ;;
                5432) echo "  PostgreSQL 포트(${port}) 개방 - 외부 접근 차단 권장"; HIGH=$((HIGH + 1)); SCORE=$((SCORE - 10)) ;;
            esac
        fi
    fi
done

# 6. 결과 생성
echo "[6/6] 결과 파일 생성 중..."

SCORE=$((SCORE < 0 ? 0 : SCORE))

cat > "${OUTPUT_FILE}" << EOF
{
  "version": "1.0",
  "target": "${TARGET}",
  "timestamp": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "scanner": "CERT SecuAudit CLI Scanner v1.0",
  "summary": {
    "score": ${SCORE},
    "critical": ${CRITICAL},
    "high": ${HIGH},
    "medium": ${MEDIUM},
    "low": ${LOW}
  },
  "checks": {
    "ssl_status": "${SSL_STATUS}",
    "open_ports": "$(echo ${OPEN_PORTS:-} | tr '\n' ',')",
    "missing_headers": "$(echo ${MISSING_HEADERS:-} | tr '\n' ',')"
  },
  "findings": [
    $(if [ ${CRITICAL} -gt 0 ]; then echo '{"title": "SSL/TLS 미설정", "severity": "critical", "description": "SSL 인증서가 없거나 만료되었습니다. HTTPS를 설정하세요.", "recommendation": "Let\'s Encrypt 또는 상용 SSL 인증서 설치"}'; fi)
    $(if [ ${HIGH} -gt 0 ]; then echo ', {"title": "불필요한 서비스 포트 개방", "severity": "high", "description": "FTP/DB 포트가 외부에 개방되어 있습니다.", "recommendation": "불필요한 포트 차단, SFTP/SSH 키 인증 사용"}'; fi)
    $(if [ ${MEDIUM} -gt 0 ]; then echo ', {"title": "보안 헤더 누락", "severity": "medium", "description": "HSTS, CSP 등 보안 헤더가 설정되지 않았습니다.", "recommendation": "웹서버에 보안 헤더 추가"}'; fi)
    $(if [ ${LOW} -gt 0 ]; then echo ', {"title": "보안 설정 개선 필요", "severity": "low", "description": "X-Frame-Options, X-Content-Type-Options 등 추가 보안 설정이 필요합니다.", "recommendation": "보안 헤더 전체 설정 권장"}'; fi)
  ]
}
EOF

echo ""
echo "✅ 진단 완료!"
echo "📊 보안 점수: ${SCORE}/100"
echo "🔴 Critical: ${CRITICAL} | 🟠 High: ${HIGH} | 🟡 Medium: ${MEDIUM} | 🟢 Low: ${LOW}"
echo "📁 결과 파일: ${OUTPUT_FILE}"
echo ""
echo "위 결과 파일을 CERT SecuAudit 플랫폼에 업로드하여 상세 분석 리포트를 받으세요."
