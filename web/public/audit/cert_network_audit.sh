#!/usr/bin/env bash
# CERT SecurityAI Lab - 네트워크 장비 설정 점검(Cisco IOS 유사 문법). 저장한 설정 파일만 읽고 장비에는 접속하지 않음
# 사용법: bash cert_network_audit.sh running-config.txt > result.json
set -u                                                        # 미정의 변수 차단
export LC_ALL=C                                               # 문자 처리 기준 고정
FILE="${1:-}"                                                 # 분석할 설정 파일
[ -r "$FILE" ] || { echo "사용법: bash $0 <설정파일>" >&2; exit 1; }   # 파일이 없으면 중단
CFG="$(tr -d '\r' < "$FILE")"                                 # Windows 줄바꿈 제거
has() { printf '%s\n' "$CFG" | grep -Eiq "$1"; }              # 설정에 패턴이 있는지 확인
has '^(hostname|interface|line vty)' || { echo "네트워크 설정 파일로 보이지 않습니다." >&2; exit 1; }   # 엉뚱한 파일을 양호로 판정하지 않음
VTY="$(printf '%s\n' "$CFG" | awk '/^line vty/{f=1;print;next} /^[^ ]/{f=0} f')"   # 원격 접속(vty) 블록만 추출
vty() { printf '%s\n' "$VTY" | grep -Eiq "$1"; }              # vty 블록 안에서 검색
ROWS=""                                                       # 결과 누적
r() { ROWS="${ROWS:+$ROWS,}{\"code\":\"$1\",\"status\":\"$2\",\"evidence\":\"$3\"}"; }   # 근거는 고정 문구만 사용(비밀값 유출 방지)

if vty 'transport input.*(telnet|all)'; then r CN-01 VULNERABLE "vty에서 telnet 허용"; elif vty 'transport input ssh'; then r CN-01 SAFE "vty는 ssh 사용"; else r CN-01 MANUAL "transport input 미지정(장비 기본값 확인)"; fi   # 평문 접속
if has '^enable password'; then r CN-02 VULNERABLE "enable password 사용"; elif has '^enable (algorithm-type [a-z0-9]+ )?secret'; then r CN-02 SAFE "enable secret 사용"; else r CN-02 MANUAL "enable 인증 설정 없음"; fi   # 관리자 암호 방식
if has '^service password-encryption'; then r CN-03 SAFE "설정 암호 암호화 사용"; else r CN-03 VULNERABLE "service password-encryption 없음"; fi   # 설정 내 암호 보호
if has '^snmp-server community (public|private)([[:space:]]|$)'; then r CN-04 VULNERABLE "기본 community 사용"; else r CN-04 SAFE "public/private 미사용"; fi   # SNMP 기본값
if has '^logging (host )?[0-9]+\.'; then r CN-05 SAFE "원격 로그 서버 지정"; else r CN-05 VULNERABLE "원격 로그 서버 없음"; fi   # 로그 전송
if has '^ntp server'; then r CN-06 SAFE "NTP 서버 지정"; else r CN-06 VULNERABLE "NTP 서버 없음"; fi   # 시간 동기화
if vty 'exec-timeout 0 0'; then r CN-07 VULNERABLE "세션 만료 없음"; elif vty 'exec-timeout'; then r CN-07 SAFE "세션 만료 설정"; else r CN-07 MANUAL "exec-timeout 미지정(기본값 확인)"; fi   # 유휴 세션
if [ -z "$VTY" ]; then r CN-08 MANUAL "line vty 블록 없음"; elif vty 'access-class .+ in'; then r CN-08 SAFE "vty 접속 ACL 적용"; else r CN-08 VULNERABLE "vty 접속 ACL 없음"; fi   # 관리 접속 제한

NAME="$(printf '%s\n' "$CFG" | awk '/^hostname /{print $2; exit}' | tr -cd 'A-Za-z0-9._-')"   # 장비명(안전한 문자만)
printf '{"meta":{"hostname":"%s","os":"network-config","script_version":"2026.12"},"results":[%s]}\n' "${NAME:-unknown}" "$ROWS"   # 최종 JSON
