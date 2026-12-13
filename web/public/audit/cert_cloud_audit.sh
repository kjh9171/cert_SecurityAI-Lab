#!/usr/bin/env bash
# CERT SecurityAI Lab - AWS 계정 점검(조회 API만 호출). SecurityAudit 수준의 읽기 권한 권장
# 사용법: bash cert_cloud_audit.sh > result.json
set -u                                                        # 미정의 변수 차단
export AWS_PAGER=""                                           # 출력 중간 대기 방지
command -v aws >/dev/null || { echo "AWS CLI가 필요합니다." >&2; exit 1; }   # 도구 확인
ACCOUNT="$(aws sts get-caller-identity --query Account --output text 2>/dev/null)" || { echo "AWS 인증에 실패했습니다." >&2; exit 1; }   # 인증 확인
ROWS=""                                                       # 결과 누적
r() { ROWS="${ROWS:+$ROWS,}{\"code\":\"$1\",\"status\":\"$2\",\"evidence\":\"$3\"}"; }   # 결과 1건 추가
judge() { if [ -z "$2" ]; then r "$1" MANUAL "조회 실패(권한 확인)"; elif [ "$2" = "$3" ]; then r "$1" SAFE "$4=$2"; else r "$1" VULNERABLE "$4=$2"; fi; }   # 기대값 비교 판정

judge CC-01 "$(aws iam get-account-summary --query 'SummaryMap.AccountMFAEnabled' --output text 2>/dev/null)" 1 AccountMFAEnabled   # 루트 MFA
judge CC-02 "$(aws iam get-account-summary --query 'SummaryMap.AccountAccessKeysPresent' --output text 2>/dev/null)" 0 AccountAccessKeysPresent   # 루트 키
out="$(aws iam get-account-password-policy --query 'PasswordPolicy.MinimumPasswordLength' --output text 2>&1)"   # 암호 정책(오류 메시지 포함)
if [[ "$out" =~ ^[0-9]+$ ]]; then if [ "$out" -ge 14 ]; then r CC-03 SAFE "최소 길이 $out"; else r CC-03 VULNERABLE "최소 길이 $out"; fi; elif [[ "$out" == *NoSuchEntity* ]]; then r CC-03 VULNERABLE "암호 정책 없음"; else r CC-03 MANUAL "조회 실패"; fi   # 판정

REGIONS="$(aws ec2 describe-regions --query 'Regions[].RegionName' --output text 2>/dev/null)"   # 활성 리전 전체
open=0; plain=0; failed=0                                     # 노출 규칙 수, 암호화 미설정 리전 수, 조회 실패 수
Q="length(SecurityGroups[].IpPermissions[] | [?(IpProtocol=='-1' || (FromPort<=\`22\` && ToPort>=\`22\`) || (FromPort<=\`3389\` && ToPort>=\`3389\`)) && (length(IpRanges[?CidrIp=='0.0.0.0/0'])>\`0\` || length(Ipv6Ranges[?CidrIpv6=='::/0'])>\`0\`)])"   # 전체 공개 원격접속 규칙 수
for region in $REGIONS; do                                    # 리전별 확인(현재 리전만 보면 누락 가능)
  n="$(aws ec2 describe-security-groups --region "$region" --query "$Q" --output text 2>/dev/null)"   # 보안 그룹 조회
  e="$(aws ec2 get-ebs-encryption-by-default --region "$region" --query EbsEncryptionByDefault --output text 2>/dev/null)"   # 기본 암호화
  if [[ "$n" =~ ^[0-9]+$ ]]; then open=$((open + n)); else failed=1; fi   # 합산 또는 실패 표시
  case "$e" in True) ;; False) plain=$((plain + 1)) ;; *) failed=1 ;; esac   # 미설정 리전 계수
done                                                          # 반복 끝
if [ "$open" -gt 0 ]; then r CC-04 VULNERABLE "전체 공개 원격접속 규칙 $open건"; elif [ -z "$REGIONS" ] || [ "$failed" = 1 ]; then r CC-04 MANUAL "일부 리전 조회 실패"; else r CC-04 SAFE "전 리전 공개 규칙 없음"; fi   # 실패가 섞이면 양호로 단정하지 않음
trail="$(aws cloudtrail describe-trails --query 'trailList[0].TrailARN' --output text 2>/dev/null)"   # 추적 1건 확인
if [ -z "$trail" ]; then r CC-05 MANUAL "조회 실패"; elif [ "$trail" = "None" ]; then r CC-05 VULNERABLE "CloudTrail 추적 없음"; else judge CC-05 "$(aws cloudtrail get-trail-status --name "$trail" --query IsLogging --output text 2>/dev/null)" True IsLogging; fi   # 기록 중인지 확인
out="$(aws s3control get-public-access-block --account-id "$ACCOUNT" --query 'PublicAccessBlockConfiguration.[BlockPublicAcls,IgnorePublicAcls,BlockPublicPolicy,RestrictPublicBuckets]' --output text 2>&1)"   # 계정 퍼블릭 차단
if [[ "$out" == *NoSuchPublicAccessBlock* || "$out" == *False* ]]; then r CC-06 VULNERABLE "퍼블릭 액세스 차단 미흡"; elif [[ "$out" == *True* ]]; then r CC-06 SAFE "4개 옵션 사용"; else r CC-06 MANUAL "조회 실패"; fi   # 판정
if [ "$plain" -gt 0 ]; then r CC-07 VULNERABLE "기본 암호화 미사용 리전 $plain곳"; elif [ -z "$REGIONS" ] || [ "$failed" = 1 ]; then r CC-07 MANUAL "일부 리전 조회 실패"; else r CC-07 SAFE "전 리전 사용"; fi   # 판정
r CC-08 MANUAL "미사용 계정·키를 담당자가 확인"                # 업무 판단 필요
printf '{"meta":{"hostname":"aws-%s","os":"AWS","script_version":"2026.12"},"results":[%s]}\n' "$ACCOUNT" "$ROWS"   # 최종 JSON
