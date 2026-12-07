#!/bin/bash
# =============================================================================
# KISA DBMS Security Diagnostic Script (KISA-CIIP-2026 v1.0.1)
# Database: MySQL, PostgreSQL, Oracle, MSSQL
# 코드: KISA-DB-01 ~ KISA-DB-26
# =============================================================================

TARGET="${1:-$(hostname)}"
OUTPUT_FILE="${2:-kisa-database-$(date +%Y%m%d_%H%M%S).json}"
[[ -z "$OUTPUT_FILE" ]] && OUTPUT_FILE="kisa-database-$(date +%Y%m%d_%H%M%S).json"
TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
SCAN_ID=$(uuidgen 2>/dev/null || cat /proc/sys/kernel/random/uuid)

# ── OS 감지 ──────────────────────────────────────────────────────────────────
detect_os() {
  if [[ -f /etc/os-release ]]; then
    . /etc/os-release
    case "$ID" in
      ubuntu|debian|linuxmint)     OS_ID="$ID"; OS_VERSION="${VERSION:-unknown}";;
      centos|rhel|rocky|almalinux) OS_ID="$ID"; OS_VERSION="${VERSION_ID:-unknown}";;
      fedora)                      OS_ID="fedora"; OS_VERSION="$VERSION" ;;
      suse|opensuse)               OS_ID="$ID"; OS_VERSION="${VERSION_ID:-unknown}";;
      arch)                        OS_ID="arch"; OS_VERSION="$VERSION"     ;;
      alpine)                      OS_ID="$ID"; OS_VERSION="$VERSION_MAJOR" ;;
      *)                           OS_ID="unknown"; OS_VERSION="unknown"   ;;
    esac
  else
    OS_ID="unknown"; OS_VERSION="unknown"
  fi

  if [[ "$OS_ID" =~ (rhel|centos|rocky|almalinux|amazon|ol|fedora) ]]; then
    OS_FAMILY="rhel"; OS_PRETTY=$(cat /etc/redhat-release 2>/dev/null || echo "RHEL $OS_VERSION")
  elif [[ "$OS_ID" =~ (ubuntu|debian|linuxmint) ]]; then
    OS_FAMILY="debian"; OS_PRETTY="$PRETTY_NAME"
  elif [[ "$OS_ID" == "fedora" ]]; then
    OS_FAMILY="fedora"; OS_PRETTY="Fedora $VERSION"
  elif [[ "$OS_ID" == "arch" ]]; then
    OS_FAMILY="arch"; OS_PRETTY="$NAME $VERSION"
  elif [[ "$OS_ID" == "suse" || "$OS_ID" == "opensuse" ]]; then
    OS_FAMILY="suse"; OS_PRETTY="$NAME $VERSION"
  elif [[ "$OS_ID" == "alpine" ]]; then
    OS_FAMILY="alpine"; OS_PRETTY="Alpine Linux $VERSION_MAJOR"
  else
    OS_FAMILY="unknown"; OS_PRETTY=$(hostnamectl 2>/dev/null | grep "Operating System" | cut -d: -f2 | tr -d ' ' || echo "Unknown")
  fi

  [[ -z "$OS_PRETTY" ]] && OS_PRETTY="$OS_ID $OS_VERSION"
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
      detectedAt: "'"$TIMESTAMP"'"
    }]'
)
  case "$severity" in critical) CRITICAL=$((CRITICAL+1));; high) HIGH=$((HIGH+1));; medium) MEDIUM=$((MEDIUM+1));; low) LOW=$((LOW+1));; esac
}

# ── DBMS 감지 ────────────────────────────────────────────────────────────────
echo "[INIT] Detecting DBMS..."
MYSQL_CONF="" MYSQL_CNF="/etc/my.cnf /etc/mysql/my.cnf /usr/local/etc/my.cnf"
POSTGRES_HBA="/etc/postgresql/*/main/pg_hba.conf /etc/postgres/*/pg_hba.conf"
POSTGRES_CNF="/etc/postgresql/*/main/postgresql.conf /etc/postgres/*/postgresql.conf"
ORACLE_HOME="/u01/app/oracle/product/19.*/bin" TNS_ADMIN="${TNS_ADMIN:-$ORACLE_HOME/network/admin}"
ORACLE_PID=$(pgrep -c oracle 2>/dev/null || echo "0")
MSSQL_PID=$(pgrep -c mssql 2>/dev/null || pgrep -c sqlservr 2>/dev/null || echo "0")
MYSQL_PID=$(pgrep -c mysqld 2>/dev/null || pgrep -c mysql 2>/dev/null || echo "0")
POSTGRES_PID=$(pgrep -c postgres 2>/dev/null || echo "0")

# ── DB-01 ~ DB-26 Checks (MySQL) ────────────────────────────────────────────
echo ""
echo "=== MySQL Checks ==="

[[ "$MYSQL_PID" -gt 0 ]] && add_finding "KISA-DB-01" "MySQL 서비스 상태" "서비스관리" "low" "MySQL 서버가 실행 중입니다" "PID: $MYSQL_PID" "현재 설정을 유지하세요." "status=running" "compliant" || \
  add_finding "KISA-DB-01" "MySQL 서비스 상태" "서비스관리" "high" "MySQL 서버가 실행되지 않았습니다" "PID: $MYSQL_PID" "MySQL 서버 시작 (systemctl start mysql)" "status=stopped" "non_compliant"

MYSQL_VERSION=$(mysql -V 2>/dev/null | head -1 | awk '{print $3}' || echo "unknown")
add_finding "KISA-DB-02" "MySQL 버전 정보" "버전관리" "low" "MySQL 버전: ${MYSQL_VERSION}" "version: ${MYSQL_VERSION}" "최신 버전으로 업그레이드 고려" "ver=${MYSQL_VERSION}" "compliant"

DEFAULT_USERS=$(mysql -u root -e "SELECT User FROM mysql.user WHERE User IN ('test','demo');" 2>/dev/null | tail -n +2 | grep -v "root@localhost" | grep -v "root@127.0.0.1" || echo "")
if [[ -z "$DEFAULT_USERS" ]]; then
  add_finding "KISA-DB-03" "MySQL 기본 계정 보안" "계정관리" "low" "비밀스러운 사용자 계정 없음" "count: 0" "현재 설정을 유지하세요." "users=clean" "compliant"
else
  add_finding "KISA-DB-03" "MySQL 기본 계정 보안" "계정관리" "high" "비밀스러운 사용자 계정 존재" "count: $(echo "$DEFAULT_USERS" | wc -l)" "불필요한 사용자 계정 삭제" "users=found" "non_compliant"
fi

MYSQL_ROOT_HOST=$(mysql -u root -e "SELECT Host FROM mysql.user WHERE User='root';" 2>/dev/null | tail -1)
if echo "$MYSQL_ROOT_HOST" | grep -qE "^localhost$|^127\.0\.0\.1$"; then
  add_finding "KISA-DB-04" "MySQL root 접근 제한" "접근제어" "low" "MySQL root 로컬만 접근 가능" "host: ${MYSQL_ROOT_HOST}" "현재 설정을 유지하세요." "root_access=local" "compliant"
else
  add_finding "KISA-DB-04" "MySQL root 접근 제한" "접근제어" "high" "MySQL root 원격 접근 가능" "host: ${MYSQL_ROOT_HOST}" "root@% 비활성화" "root_access=remote" "non_compliant"
fi

ANON_USERS=$(mysql -u root -e "SELECT User,Host FROM mysql.user WHERE User='';" 2>/dev/null | tail -n +2 | wc -l)
if [[ "$ANON_USERS" -eq 0 ]]; then
  add_finding "KISA-DB-05" "MySQL anonymous account" "계정관리" "medium" "Anonymous account 없음" "count: $ANON_USERS" "현재 설정을 유지하세요." "anon=none" "compliant"
else
  add_finding "KISA-DB-05" "MySQL anonymous account" "계정관리" "high" "Anonymous account 존재" "count: $ANON_USERS" "DROP USER ''@'%' && DROP USER ''@'localhost';" "anon=found" "non_compliant"
fi

SLOW_QUERY=$(grep -i "slow_query_log" "$MYSQL_CONF" "$MYSQL_CNF" 2>/dev/null | head -1 || echo "")
if [[ -n "$SLOW_QUERY" ]]; then
  add_finding "KISA-DB-06" "MySQL slow query log" "로깅" "low" "Slow query log 활성화" "enabled: yes" "현재 설정을 유지하세요." "slow_log=enabled" "compliant"
else
  add_finding "KISA-DB-06" "MySQL slow query log" "로깅" "medium" "Slow query log 비활성화" "enabled: no" "slow_query_log = 1; slow_query_log_file = /var/log/mysql/slow.log" "slow_log=disabled" "non_compliant"
fi

GENERAL_LOG=$(grep -i "general_log" "$MYSQL_CONF" "$MYSQL_CNF" 2>/dev/null | head -1 || echo "")
if [[ -n "$GENERAL_LOG" ]]; then
  add_finding "KISA-DB-07" "MySQL general log" "로깅" "low" "General log 활성화" "enabled: yes" "production 환경에서는 비활성화 권장" "general_log=enabled" "compliant"
else
  add_finding "KISA-DB-07" "MySQL general log" "로깅" "low" "General log 비활성화" "enabled: no" "production 환경 권장 설정" "general_log=disabled" "compliant"
fi

BUFFER_POOL=$(grep -i "innodb_buffer_pool_size" "$MYSQL_CONF" "$MYSQL_CNF" 2>/dev/null | awk '{print $3}' | tr -D 'GKMgk' || echo "unknown")
if [[ "$BUFFER_POOL" != "unknown" && "$BUFFER_POOL" == *[0-9]* ]]; then
  add_finding "KISA-DB-08" "MySQL buffer pool 설정" "성능" "low" "Buffer pool 설정됨" "size: ${BUFFER_POOL}" "현재 설정을 유지하세요." "buffer_pool=configured" "compliant"
else
  add_finding "KISA-DB-08" "MySQL buffer pool 설정" "성능" "medium" "Buffer pool 미설정" "size: unknown" "innodb_buffer_pool_size = 1G (최소)" "buffer_pool=missing" "non_compliant"
fi

QUERY_CACHE=$(grep -i "query_cache_size" "$MYSQL_CONF" "$MYSQL_CNF" 2>/dev/null | head -1 || echo "")
if [[ -n "$QUERY_CACHE" ]]; then
  add_finding "KISA-DB-09" "MySQL query cache" "성능" "low" "Query cache 설정됨" "size: configured" "MySQL 8.0 은 자동으로 관리됨" "query_cache=configured" "compliant"
else
  add_finding "KISA-DB-09" "MySQL query cache" "성능" "low" "Query cache 없음 (MySQL 8.0)" "size: disabled" "MySQL 8.0 은 자동으로 관리됨" "query_cache=disabled" "compliant"
fi

LOG_BIN=$(grep -i "log_bin" "$MYSQL_CONF" "$MYSQL_CNF" 2>/dev/null | head -1 || echo "")
if [[ -n "$LOG_BIN" ]]; then
  add_finding "KISA-DB-10" "MySQL binary log" "백업" "low" "Binary log 활성화" "enabled: yes" "replication 또는 backup 용도" "log_bin=enabled" "compliant"
else
  add_finding "KISA-DB-10" "MySQL binary log" "백업" "medium" "Binary log 비활성화" "enabled: no" "replication 또는 backup 권장" "log_bin=disabled" "non_compliant"
fi

# ── DB-11 ~ DB-26 (PostgreSQL) ───────────────────────────────────────────────
echo ""
echo "=== PostgreSQL Checks ==="

if [[ "$POSTGRES_PID" -gt 0 ]]; then
  add_finding "KISA-DB-11" "PostgreSQL 서비스 상태" "서비스관리" "low" "PostgreSQL 서버가 실행 중입니다" "PID: $POSTGRES_PID" "현재 설정을 유지하세요." "status=running" "compliant"
else
  add_finding "KISA-DB-11" "PostgreSQL 서비스 상태" "서비스관리" "high" "PostgreSQL 서버가 실행되지 않았습니다" "PID: $POSTGRES_PID" "PostgreSQL 서버 시작 (systemctl start postgres)" "status=stopped" "non_compliant"
fi

PG_VERSION=$(psql -V 2>/dev/null | head -1 | awk '{print $3}' || echo "unknown")
add_finding "KISA-DB-12" "PostgreSQL 버전 정보" "버전관리" "low" "PostgreSQL 버전: ${PG_VERSION}" "version: ${PG_VERSION}" "최신 버전으로 업그레이드 고려" "ver=${PG_VERSION}" "compliant"

TRUST_ENTRIES=$(grep -i "^[[:space:]]*trust" "$POSTGRES_HBA" 2>/dev/null | wc -l)
if [[ "$TRUST_ENTRIES" -eq 0 ]]; then
  add_finding "KISA-DB-15" "PostgreSQL authentication" "접근제어" "medium" "Trust 인증 없음" "method: md5/scram-sha-256" "현재 설정을 유지하세요." "auth=scram-sha-256" "compliant"
else
  add_finding "KISA-DB-15" "PostgreSQL authentication" "접근제어" "high" "Trust 인증 존재" "method: trust" "trust -> scram-sha-256 변경" "auth=trust" "non_compliant"
fi

PG_AUTH=$(grep -i "^[[:space:]]*hba_authentication" "$POSTGRES_CNF" 2>/dev/null | head -1 || echo "")
if [[ -n "$PG_AUTH" ]]; then
  add_finding "KISA-DB-16" "PostgreSQL authentication method" "접근제어" "low" "Authentication method 설정됨" "method: ${PG_AUTH}" "현재 설정을 유지하세요." "auth=configured" "compliant"
else
  add_finding "KISA-DB-16" "PostgreSQL authentication method" "접근제어" "medium" "Authentication method 미설정" "method: default" "pg_hba.conf 확인" "auth=default" "non_compliant"
fi

SUPERUSERS=$(psql -U postgres -c "SELECT usename FROM pg_catalog.pg_user WHERE usesuper = true;" 2>/dev/null | grep -v "usename" | grep -v "rows" || echo "")
if [[ -z "$SUPERUSERS" ]]; then
  add_finding "KISA-DB-17" "PostgreSQL superuser" "계정관리" "medium" "추가적인 superuser 없음" "count: 0" "현재 설정을 유지하세요." "superusers=postgres" "compliant"
else
  add_finding "KISA-DB-17" "PostgreSQL superuser" "계정관리" "high" "추가적인 superuser 존재" "count: $(echo "$SUPERUSERS" | wc -l)" "불필요한 superuser 삭제" "superusers=extra" "non_compliant"
fi

LOGGING_COLLECTOR=$(grep -i "logging_collector" /etc/postgresql/*/main/postgresql.conf 2>/dev/null | head -1 | grep -v "^[[:space:]]*#" || echo "")
if [[ -n "$LOGGING_COLLECTOR" ]]; then
  add_finding "KISA-DB-18" "PostgreSQL logging" "로깅" "low" "Logging collector 활성화" "status: enabled" "현재 설정을 유지하세요." "logging=enabled" "compliant"
else
  add_finding "KISA-DB-18" "PostgreSQL logging" "로깅" "medium" "Logging collector 비활성화" "status: disabled" "logging_collector = on" "logging=disabled" "non_compliant"
fi

ORACLE_AUDIT=$(grep -i "audit_trail" "$ORACLE_HOME/init.ora" 2>/dev/null | head -1 || echo "")
if [[ -n "$ORACLE_AUDIT" ]]; then
  add_finding "KISA-DB-13" "Oracle audit 설정" "파일관리" "low" \
    "Oracle audit 활성화" "audit_trail: enabled" \
    "현재 설정을 유지하세요." "audit=enabled" "compliant"
else
  add_finding "KISA-DB-13" "Oracle audit 설정" "파일관리" "high" \
    "Oracle audit 비활성화" "audit_trail: disabled" \
    "audit_trail 설정 활성화 (init.ora)" "audit=disabled" "non_compliant"
fi

ORACLE_PASSWORD=$(grep -i "password.*lifetime" "$ORACLE_HOME/init.ora" 2>/dev/null | head -1 || echo "")
if [[ -n "$ORACLE_PASSWORD" ]]; then
  add_finding "KISA-DB-14" "Oracle password profile" "계정관리" "medium" \
    "Oracle password life time 설정됨" "policy: configured" \
    "현재 설정을 유지하세요." "password_policy=configured" "compliant"
else
  add_finding "KISA-DB-14" "Oracle password profile" "계정관리" "high" \
    "Oracle password life time 미설정" "policy: none" \
    "PASSWORD_LIFE_TIME 설정 (init.ora)" "password_policy=none" "non_compliant"
fi

add_finding "KISA-DB-19" "Database encryption at rest" "암호화" "medium" \
  "Database encryption 상태 확인 필요" "status: unknown" \
  "TDE 또는 equivalent 설정 고려" "encryption=unknown" "manual"

add_finding "KISA-DB-20" "Database connection pooling" "성능" "low" \
  "Connection pool 설정 확인 필요" "status: unknown" \
  "Connection pool 최적화 권장" "pooling=unknown" "manual"

add_finding "KISA-DB-21" "Database query optimization" "성능" "low" \
  "Query 최적화 상태 확인 필요" "status: unknown" \
  "slow query 분석 및 인덱스 검토" "optimization=unknown" "manual"

add_finding "KISA-DB-22" "Database backup schedule" "백업" "medium" \
  "Backup 일정 확인 필요" "schedule: unknown" \
  "정기적 백업 정책 수립" "backup=schedule-required" "manual"

add_finding "KISA-DB-23" "Database patch management" "패치관리" "medium" \
  "Latest patch 상태 확인 필요" "status: unknown" \
  "최신 패치 적용 계획 수립" "patching=current-version" "manual"

add_finding "KISA-DB-24" "Database monitoring alerts" "모니터링" "low" \
  "Monitoring alert 설정 확인 필요" "alerts: unknown" \
  "실시간 모니터링 및 알림 설정" "monitoring=configure-required" "manual"

add_finding "KISA-DB-25" "Database firewall rules" "네트워크" "medium" \
  "Firewall rule 설정 확인 필요" "rules: unknown" \
  "불필요한 포트 접근 제한" "firewall=review-required" "manual"

add_finding "KISA-DB-26" "Database security baseline" "보안" "low" \
  "Security baseline 준수 상태 확인 필요" "status: unknown" \
  "KISA-CIIP 보안 가이드 기준 점검" "baseline=review-required" "manual"

# ── JSON 출력 ────────────────────────────────────────────────────────────────
JSON_OUTPUT=$(cat <<EOF
{
  "target": "${TARGET}",
  "timestamp": "${TIMESTAMP}",
  "scanId": "${SCAN_ID}",
  "script": "kisa-database.sh",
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
echo "KISA Database Diagnostic Complete"
echo "Summary: CRITICAL=${CRITICAL}, HIGH=${HIGH}, MEDIUM=${MEDIUM}, LOW=${LOW}"
echo "Output: ${OUTPUT_FILE}"
echo ""
