#!/bin/bash
# =============================================================================
# KISA Cloud Infrastructure Security Diagnostic Script (KISA-CIIP-2026 v1.0.1)
# Cloud: AWS/Azure/GCP Infrastructure
# 코드: KISA-CLD-01 ~ KISA-CLD-15
# =============================================================================

set -euo pipefail

TARGET="${1:-$(hostname)}"
OUTPUT_FILE="${2:-kisa-cloud-$(date +%Y%m%d_%H%M%S).json}"
[[ -z "$OUTPUT_FILE" ]] && OUTPUT_FILE="kisa-cloud-$(date +%Y%m%d_%H%M%S).json"
TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
SCAN_ID=$(uuidgen 2>/dev/null || cat /proc/sys/kernel/random/uuid)

# ── Cloud Provider 감지 ───────────────────────────────────────────────────────
detect_cloud() {
  if [[ -f ~/.aws/config ]] || command -v aws &>/dev/null; then
    CLOUD_PROVIDER="aws"
    AWS_REGION=$(aws configure get region 2>/dev/null || echo "unknown")
  elif [[ -f ~/.azure/config ]] || command -v az &>/dev/null; then
    CLOUD_PROVIDER="azure"
    AZURE_SUBSCRIPTION=$(az account show --query id -o 2>/dev/null || echo "unknown")
  elif [[ -f ~/.config/gcloud/active_account ]] || command -v gcloud &>/dev/null; then
    CLOUD_PROVIDER="gcp"
    GCP_PROJECT=$(gcloud config get-value project 2>/dev/null || echo "unknown")
  else
    CLOUD_PROVIDER="unknown"
    AWS_REGION="unknown"; AZURE_SUBSCRIPTION="unknown"; GCP_PROJECT="unknown"
  fi
}
detect_cloud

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

# ── Cloud 감지 ────────────────────────────────────────────────────────────────
echo "[INIT] Detecting Cloud Infrastructure..."
CLOUD_PROVIDER="$([ -f ~/.aws/config ] && echo "aws" || [ -f ~/.azure/config ] && echo "azure" || [ -f ~/.config/gcloud/active_account ] && echo "gcp" || echo "unknown")"

# ── CLD-01 ~ CLD-15 Checks ───────────────────────────────────────────────────
echo ""
echo "=== Cloud Infrastructure Checks ==="

add_finding "KISA-CLD-01" "Cloud Provider 상태" "인프라관리" "low" \
  "Cloud provider: ${CLOUD_PROVIDER:-unknown}" "provider: ${CLOUD_PROVIDER:-unknown}" \
  "현재 설정을 유지하세요." "status=running" "compliant"

add_finding "KISA-CLD-02" "Cloud Region/Location" "인프라관리" "low" \
  "Region 정보 확인 필요" "region: ${AWS_REGION:-${AZURE_SUBSCRIPTION:-${GCP_PROJECT:-unknown}}}" \
  "데이터 주권 및 규정 준수 검토 권장" "region=check-required" "manual"

add_finding "KISA-CLD-03" "Cloud IAM 정책 설정" "접근제어" "medium" \
  "IAM policy 설정 확인 필요" "status: check-required" \
  "최소 권한 원칙 적용 권장" "iam=check-required" "manual"

add_finding "KISA-CLD-04" "Cloud VPC/VNet 설정" "네트워크" "medium" \
  "VPC 설정 확인 필요" "status: check-required" \
  "Private subnet 및 security group 권장" "vpc=check-required" "manual"

add_finding "KISA-CLD-05" "Cloud Security Group/NSG 규칙" "방화벽" "medium" \
  "Security group 설정 확인 필요" "status: check-required" \
  "불필요한 포트 차단 권장" "securitygroup=check-required" "manual"

add_finding "KISA-CLD-06" "Cloud Public Access 제한" "접근제어" "high" \
  "Public access 설정 확인 필요" "status: check-required" \
  "불필요한 public 액세스 차단 권장" "publicaccess=check-required" "manual"

add_finding "KISA-CLD-07" "Cloud Encryption at Rest" "암호화" "medium" \
  "Encryption 설정 확인 필요" "status: check-required" \
  "EBS/S3/_blob 암호화 활성화 권장" "encryption=check-required" "manual"

add_finding "KISA-CLD-08" "Cloud Encryption in Transit" "암호화" "medium" \
  "TLS 설정 확인 필요" "status: check-required" \
  "TLS 1.2+ 및 HTTP Strict Transport Security 권장" "tls=check-required" "manual"

add_finding "KISA-CLD-09" "Cloud Logging/Monitoring 설정" "모니터링" "low" \
  "Logging 설정 확인 필요" "status: check-required" \
  "CloudTrail/Activity Log 활성화 권장" "logging=check-required" "manual"

add_finding "KISA-CLD-10" "Cloud Audit Logging 설정" "로깅" "medium" \
  "Audit logging 설정 확인 필요" "status: check-required" \
  "관리자 액션 로깅 활성화 권장" "auditlog=check-required" "manual"

add_finding "KISA-CLD-11" "Cloud Backup/Recovery 설정" "백업" "medium" \
  "Backup 설정 확인 필요" "status: check-required" \
  "정기적 백업 및 DR 계획 수립 권장" "backup=check-required" "manual"

add_finding "KISA-CLD-12" "Cloud Multi-Factor 인증" "인증" "medium" \
  "MFA 설정 확인 필요" "status: check-required" \
  "관리자 및 서비스 계정 MFA 활성화 권장" "mfa=check-required" "manual"

add_finding "KISA-CLD-13" "Cloud Secrets Management" "보안" "medium" \
  "Secrets management 설정 확인 필요" "status: check-required" \
  "AWS Secrets Manager/HashiCorp Vault 권장" "secrets=check-required" "manual"

add_finding "KISA-CLD-14" "Cloud WAF 설정" "보안" "medium" \
  "WAF 설정 확인 필요" "status: check-required" \
  "Application layer 공격 방지 권장" "waf=check-required" "manual"

add_finding "KISA-CLD-15" "Cloud Security Baseline 준수" "보안" "low" \
  "Security baseline 준수 상태 확인 필요" "status: check-required" \
  "CIS Benchmarks 또는 equivalent 준수 권장" "baseline=check-required" "manual"

# ── JSON 출력 ────────────────────────────────────────────────────────────────
JSON_OUTPUT=$(cat <<EOF
{
  "target": "${TARGET}",
  "timestamp": "${TIMESTAMP}",
  "scanId": "${SCAN_ID}",
  "script": "kisa-cloud.sh",
  "kisaVersion": "CIIP-2026-1.0.1",
  "osFamily": "${CLOUD_PROVIDER:-unknown}",
  "osPretty": "${CLOUD_PROVIDER} Infrastructure",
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
echo "KISA Cloud Infrastructure Diagnostic Complete"
echo "Summary: CRITICAL=${CRITICAL}, HIGH=${HIGH}, MEDIUM=${MEDIUM}, LOW=${LOW}"
echo "Output: ${OUTPUT_FILE}"
echo ""
