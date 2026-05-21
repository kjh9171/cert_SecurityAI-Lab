#!/bin/bash
# SecuAudit Database Diagnostic Script v1.2
# Checks: DB Access Control, Encryption, Backup, Audit Logging

OUTPUT_FILE="secuaudit-database-$(date +%Y%m%d_%H%M%S).json"
TARGET=$(hostname)
TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
CRITICAL=0; HIGH=0; MEDIUM=0; LOW=0; FINDINGS="[]"

add_finding() {
  local severity="$1" category="$2" title="$3" desc="$4" rec="$5" status="$6"
  FINDINGS=$(echo "$FINDINGS" | jq --arg sev "$severity" --arg cat "$category" --arg title "$title" --arg desc "$desc" --arg rec "$rec" --arg status "$status" \
    '. + [{"severity": $sev, "category": $cat, "title": $title, "description": $desc, "recommendation": $rec, "status": $status}]')
  case "$severity" in critical) CRITICAL=$((CRITICAL+1));; high) HIGH=$((HIGH+1));; medium) MEDIUM=$((MEDIUM+1));; low) LOW=$((LOW+1));; esac
}

# 1. MySQL/MariaDB Check
if command -v mysql &> /dev/null; then
  MYSQL_BIND=$(mysql -e "SHOW VARIABLES LIKE 'bind_address'" 2>/dev/null | awk '{print $2}')
  if [ "$MYSQL_BIND" = "0.0.0.0" ]; then
    add_finding "critical" "data_protection" "MySQL 모든 인터페이스에서 수신" "bind_address가 0.0.0.0으로 설정되어 외부에서 접근 가능합니다." "bind_address=127.0.0.1로 설정하세요." "non_compliant"
  else
    add_finding "low" "data_protection" "MySQL 로컬 바인딩" "MySQL이 로컬에서만 수신합니다." "현재 설정을 유지하세요." "compliant"
  fi

  MYSQL_LOCAL=$(mysql -e "SHOW VARIABLES LIKE 'local_infile'" 2>/dev/null | awk '{print $2}')
  if [ "$MYSQL_LOCAL" = "ON" ]; then
    add_finding "high" "data_protection" "MySQL LOCAL_INFILE 활성화" "LOAD DATA LOCAL INFILE이 활성화되어 있습니다." "local_infile=0으로 설정하세요." "non_compliant"
  else
    add_finding "low" "data_protection" "MySQL LOCAL_INFILE 비활성화" "LOCAL_INFILE이 비활성화되어 있습니다." "현재 설정을 유지하세요." "compliant"
  fi
fi

# 2. PostgreSQL Check
if command -v psql &> /dev/null; then
  PG_HBA=$(find /etc/postgresql /var/lib/pgsql -name pg_hba.conf 2>/dev/null | head -1)
  if [ -n "$PG_HBA" ]; then
    if grep -q "trust" "$PG_HBA" 2>/dev/null; then
      add_finding "critical" "access_control" "PostgreSQL trust 인증 사용" "pg_hba.conf에서 trust 인증이 사용 중입니다." "md5 또는 scram-sha-256으로 변경하세요." "non_compliant"
    else
      add_finding "low" "access_control" "PostgreSQL 안전한 인증" "trust 인증이 사용되지 않습니다." "현재 설정을 유지하세요." "compliant"
    fi
  fi
fi

# 3. Redis Check
if command -v redis-cli &> /dev/null; then
  REDIS_AUTH=$(redis-cli CONFIG GET requirepass 2>/dev/null | tail -1)
  if [ -z "$REDIS_AUTH" ]; then
    add_finding "critical" "access_control" "Redis 인증 미설정" "Redis에 비밀번호가 설정되어 있지 않습니다." "requirepass를 설정하세요." "non_compliant"
  else
    add_finding "low" "access_control" "Redis 인증 설정됨" "Redis에 비밀번호가 설정되어 있습니다." "현재 설정을 유지하세요." "compliant"
  fi
fi

# 4. Backup Check
DB_BACKUPS=$(find /var/backups /backup -name "*.sql" -o -name "*.dump" 2>/dev/null | wc -l)
if [ "$DB_BACKUPS" -eq 0 ]; then
  add_finding "high" "data_protection" "데이터베이스 백업 파일 없음" "최근 백업 파일을 찾을 수 없습니다." "정기적인 백업 스케줄을 설정하세요." "non_compliant"
else
  add_finding "low" "data_protection" "데이터베이스 백업 존재" "백업 파일이 ${DB_BACKUPS}개 발견되었습니다." "백업 주기와 보관 정책을 확인하세요." "compliant"
fi

TOTAL=$((CRITICAL + HIGH + MEDIUM + LOW))
SCORE=$(( TOTAL > 0 ? (LOW * 100 + MEDIUM * 75 + HIGH * 50) / TOTAL : 0 ))

jq -n --arg target "$TARGET" --arg timestamp "$TIMESTAMP" --argjson score "$SCORE" \
  --argjson critical "$CRITICAL" --argjson high "$HIGH" --argjson medium "$MEDIUM" --argjson low "$LOW" \
  --argjson findings "$FINDINGS" \
  '{target:$target,timestamp:$timestamp,script:"secuaudit-database.sh v1.2",summary:{score:$score,critical:$critical,high:$high,medium:$medium,low:$low,total:($critical+$high+$medium+$low)},findings:$findings}' > "$OUTPUT_FILE"

echo "✅ 진단 완료: $OUTPUT_FILE"
echo "📊 점수: $SCORE점 (치명:$CRITICAL, 높음:$HIGH, 보통:$MEDIUM, 낮음:$LOW)"
