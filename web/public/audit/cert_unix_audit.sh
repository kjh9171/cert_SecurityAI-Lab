#!/usr/bin/env bash
# CERT SecurityAI Lab - 서버(Unix/Linux) 점검 스크립트 (읽기 전용: 설정을 조회만 하고 변경하지 않음)
# 사용법: sudo bash cert_unix_audit.sh > result.json
set -u                                                        # 정의되지 않은 변수 사용을 오류로 처리
export LC_ALL=C                                               # 명령 출력 언어를 고정해 해석 오류 방지
ROWS=""                                                       # 점검 결과 JSON 조각 누적 변수
esc() { printf '%s' "$1" | tr '\n\r\t' '   ' | tr -d '\000-\037' | sed 's/\\/\\\\/g; s/"/\\"/g' | cut -c1-500; }   # JSON 문자열로 안전하게 변환(500자 제한)
r() { ROWS="${ROWS:+$ROWS,}{\"code\":\"$1\",\"status\":\"$2\",\"evidence\":\"$(esc "$3")\"}"; }   # 결과 1건 추가(코드, 판정, 근거)
mode_ok() { [ $(( 8#$1 & ~8#$2 & 8#7777 )) -eq 0 ]; }        # 파일 권한이 허용 비트를 넘지 않는지 비트 연산으로 확인
svc() { for s in "$@"; do systemctl is-active --quiet "$s" 2>/dev/null && return 0; pgrep -x "$s" >/dev/null 2>&1 && return 0; done; return 1; }   # 서비스 또는 프로세스 동작 확인

v="$(sshd -T 2>/dev/null | awk '$1=="permitrootlogin"{print $2}')"   # 실제 적용 중인 SSH 설정(root 필요)
if [ -z "$v" ]; then r CU-01 MANUAL "sshd -T 실행 불가(root 권한 또는 sshd 확인 필요)"   # 확인 불가는 추측하지 않음
elif [ "$v" = "no" ]; then r CU-01 SAFE "permitrootlogin=$v"                              # 원격 root 차단
else r CU-01 VULNERABLE "permitrootlogin=$v"; fi                                          # 허용 상태

if [ -r /etc/shadow ]; then                                                               # 읽을 수 있을 때만 판정
  v="$(awk -F: '$2==""{print $1}' /etc/shadow | paste -sd, -)"                            # 패스워드 필드가 빈 계정
  if [ -z "$v" ]; then r CU-02 SAFE "빈 패스워드 계정 없음"; else r CU-02 VULNERABLE "계정: $v"; fi   # 판정
else r CU-02 MANUAL "/etc/shadow 읽기 권한 없음(sudo 필요)"; fi                           # 권한 부족

v="$(awk -F: '$3==0 && $1!="root"{print $1}' /etc/passwd 2>/dev/null | paste -sd, -)"     # root 외 UID 0 계정
if [ -z "$v" ]; then r CU-03 SAFE "UID 0 계정은 root만 존재"; else r CU-03 VULNERABLE "추가 UID 0: $v"; fi   # 판정

v="$(awk '$1=="PASS_MAX_DAYS"{print $2}' /etc/login.defs 2>/dev/null | tail -1)"          # 패스워드 최대 사용일
if [ -z "$v" ]; then r CU-04 MANUAL "PASS_MAX_DAYS 확인 불가"                             # 설정 파일 없음
elif [ "$v" -le 90 ] 2>/dev/null; then r CU-04 SAFE "PASS_MAX_DAYS=$v"                    # 기준 충족
else r CU-04 VULNERABLE "PASS_MAX_DAYS=$v"; fi                                            # 기준 초과

for spec in "CU-05:/etc/passwd:644" "CU-06:/etc/shadow:640"; do                           # 계정 파일 2종 권한 점검
  IFS=: read -r code file max <<<"$spec"                                                  # 코드·경로·허용 권한 분리
  info="$(stat -c '%a %U' "$file" 2>/dev/null)"                                           # 권한과 소유자(GNU stat)
  if [ -z "$info" ]; then r "$code" MANUAL "$file 권한 확인 불가"                         # GNU stat이 아닌 Unix는 수동
  elif [ "${info#* }" = "root" ] && mode_ok "${info% *}" "$max"; then r "$code" SAFE "$file $info"   # 소유자와 권한 충족
  else r "$code" VULNERABLE "$file $info"; fi                                             # 기준 초과
done                                                                                      # 반복 끝

listen="$( (ss -lnt 2>/dev/null || netstat -an 2>/dev/null) )"                            # 대기 중인 포트 목록
if [ -z "$listen" ]; then r CU-07 MANUAL "포트 목록 조회 불가"                            # 도구 없음
elif printf '%s\n' "$listen" | grep -E '(LISTEN).*[:.](21|23)[[:space:]]|[:.](21|23)[[:space:]].*LISTEN' >/dev/null; then r CU-07 VULNERABLE "21 또는 23 포트 대기 중"   # 평문 서비스 발견
else r CU-07 SAFE "21·23 포트 대기 없음"; fi                                              # 미사용

if svc rsyslog syslog-ng systemd-journald syslogd; then r CU-08 SAFE "로그 서비스 동작"; else r CU-08 MANUAL "로그 서비스를 확인하지 못함"; fi   # 도구별 차이가 있어 미탐은 수동
if svc chronyd chrony ntpd ntp systemd-timesyncd; then r CU-09 SAFE "시간 동기화 서비스 동작"; else r CU-09 MANUAL "시간 동기화 서비스를 확인하지 못함"; fi   # 동일 원칙
r CU-10 MANUAL "패치 적용 이력을 담당자가 확인"                                            # 업무 영향 판단 항목

HOST="$(hostname 2>/dev/null || echo unknown)"                                            # 호스트명
printf '{"meta":{"hostname":"%s","os":"%s","script_version":"2026.12"},"results":[%s]}\n' "$(esc "$HOST")" "$(esc "$(uname -sr)")" "$ROWS"   # 최종 JSON 출력
