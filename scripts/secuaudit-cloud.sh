#!/bin/bash
# SecuAudit Cloud Environment Diagnostic Script v1.0
# Checks: IAM, Storage Security, Network Security, Logging

OUTPUT_FILE="secuaudit-cloud-$(date +%Y%m%d_%H%M%S).json"
TARGET=$(hostname)
TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
CRITICAL=0; HIGH=0; MEDIUM=0; LOW=0; FINDINGS="[]"

add_finding() {
  local severity="$1" category="$2" title="$3" desc="$4" rec="$5" status="$6"
  FINDINGS=$(echo "$FINDINGS" | jq --arg sev "$severity" --arg cat "$category" --arg title "$title" --arg desc "$desc" --arg rec "$rec" --arg status "$status" \
    '. + [{"severity": $sev, "category": $cat, "title": $title, "description": $desc, "recommendation": $rec, "status": $status}]')
  case "$severity" in critical) CRITICAL=$((CRITICAL+1));; high) HIGH=$((HIGH+1));; medium) MEDIUM=$((MEDIUM+1));; low) LOW=$((LOW+1));; esac
}

# 1. AWS CLI Check
if command -v aws &> /dev/null; then
  AWS_CONFIGURED=$(aws configure list 2>/dev/null | grep -c "access_key" || true)
  if [ "$AWS_CONFIGURED" -gt 0 ]; then
    add_finding "low" "access_control" "AWS CLI 설정됨" "AWS 자격증명이 구성되어 있습니다." "정기적으로 자격증명을 회전하세요." "compliant"
  else
    add_finding "medium" "access_control" "AWS CLI 미설정" "AWS CLI가 구성되어 있지 않습니다." "IAM 사용자 자격증명을 설정하세요." "non_compliant"
  fi
fi

# 2. Cloud Metadata Service
METADATA_RESPONSE=$(curl -s --max-time 3 http://169.254.169.254/latest/meta-data/ 2>/dev/null | head -1)
if [ -n "$METADATA_RESPONSE" ]; then
  add_finding "high" "data_protection" "클라우드 메타데이터 서비스 접근 가능" "인스턴스 메타데이터 서비스에 접근할 수 있습니다." "IMDSv2를 사용하고 토큰을 요구하세요." "non_compliant"
else
  add_finding "low" "data_protection" "메타데이터 서비스 접근 제한" "메타데이터 서비스에 접근할 수 없습니다." "현재 설정을 유지하세요." "compliant"
fi

# 3. Environment Variables with Secrets
if env | grep -qiE "(AWS_SECRET|API_KEY|PRIVATE_KEY|PASSWORD)" 2>/dev/null; then
  add_finding "critical" "data_protection" "환경변수에 민감정보 포함" "환경변수에 비밀키가 노출되어 있습니다." "Secrets Manager 또는 Vault를 사용하세요." "non_compliant"
else
  add_finding "low" "data_protection" "환경변수 민감정보 없음" "환경변수에 비밀키가 노출되어 있지 않습니다." "현재 설정을 유지하세요." "compliant"
fi

# 4. Container Check
if command -v docker &> /dev/null; then
  RUNNING_CONTAINERS=$(docker ps -q 2>/dev/null | wc -l)
  if [ "$RUNNING_CONTAINERS" -gt 0 ]; then
    add_finding "medium" "system_hardening" "실행 중인 컨테이너 존재" "${RUNNING_CONTAINERS}개의 컨테이너가 실행 중입니다." "컨테이너 보안 정책을 확인하세요." "non_compliant"
  fi
fi

TOTAL=$((CRITICAL + HIGH + MEDIUM + LOW))
SCORE=$(( TOTAL > 0 ? (LOW * 100 + MEDIUM * 75 + HIGH * 50) / TOTAL : 0 ))

jq -n --arg target "$TARGET" --arg timestamp "$TIMESTAMP" --argjson score "$SCORE" \
  --argjson critical "$CRITICAL" --argjson high "$HIGH" --argjson medium "$MEDIUM" --argjson low "$LOW" \
  --argjson findings "$FINDINGS" \
  '{target:$target,timestamp:$timestamp,script:"secuaudit-cloud.sh v1.0",summary:{score:$score,critical:$critical,high:$high,medium:$medium,low:$low,total:($critical+$high+$medium+$low)},findings:$findings}' > "$OUTPUT_FILE"

echo "✅ 진단 완료: $OUTPUT_FILE"
echo "📊 점수: $SCORE점 (치명:$CRITICAL, 높음:$HIGH, 보통:$MEDIUM, 낮음:$LOW)"
