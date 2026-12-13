#!/usr/bin/env bash
# CERT SecurityAI Lab - 데이터베이스 점검(MySQL/MariaDB, PostgreSQL). SELECT/SHOW 조회만 수행
# 사용법: DB_ENGINE=mysql bash cert_db_audit.sh > result.json  (접속 정보는 ~/.my.cnf 또는 PG* 환경 변수)
set -u                                                        # 미정의 변수 차단
ENGINE="${DB_ENGINE:-}"                                       # 점검 대상 DB 종류
case "$ENGINE" in                                             # 엔진별 조회 함수 정의
  mysql) q() { mysql -N -B -e "$1" 2>/dev/null; } ;;          # 설정 파일의 계정으로 조회(명령줄에 암호를 남기지 않음)
  postgres) q() { psql -X -t -A -c "$1" 2>/dev/null; } ;;     # .pgpass/환경 변수 인증 사용
  *) echo "DB_ENGINE=mysql 또는 postgres 를 지정하세요. 그 외 DB는 화면에서 수동 점검합니다." >&2; exit 1 ;;   # 지원 범위 안내
esac                                                          # 선택 끝
q "SELECT 1" >/dev/null || { echo "DB 접속에 실패했습니다." >&2; exit 1; }   # 접속 실패를 점검 결과로 만들지 않음
ROWS=""                                                       # 결과 누적
r() { ROWS="${ROWS:+$ROWS,}{\"code\":\"$1\",\"status\":\"$2\",\"evidence\":\"$3\"}"; }   # 근거에는 계정명 대신 건수만 기록
num() {                                                       # 숫자 조회 후 판정: 코드, 허용 최대값, 설명, SQL
  local v; v="$(q "$4")"                                      # 조회 실행
  if ! [[ "$v" =~ ^[0-9]+$ ]]; then r "$1" MANUAL "조회 권한 부족 또는 미지원"; elif [ "$v" -le "$2" ]; then r "$1" SAFE "$3 $v건"; else r "$1" VULNERABLE "$3 $v건"; fi   # 판정
}                                                             # 함수 끝
if [ "$ENGINE" = "mysql" ]; then                              # MySQL/MariaDB 점검
  num CD-01 0 "빈 패스워드 계정" "SELECT COUNT(*) FROM mysql.user WHERE authentication_string='' AND plugin IN ('','mysql_native_password','caching_sha2_password') AND user NOT LIKE 'mysql.%'"   # 인증 없는 계정
  num CD-02 0 "임의 호스트(%) 계정" "SELECT COUNT(*) FROM mysql.user WHERE host='%'"   # 접속 출발지 무제한
  num CD-03 2 "SUPER 권한 계정" "SELECT COUNT(*) FROM mysql.user WHERE Super_priv='Y' AND user NOT LIKE 'mysql.%'"   # 최고 권한
  v="$(q "SELECT @@require_secure_transport")"                # TLS 강제 여부
  case "$v" in 1|ON) r CD-04 SAFE "TLS 강제" ;; 0|OFF) r CD-04 VULNERABLE "TLS 미강제" ;; *) r CD-04 MANUAL "TLS 설정 확인 필요" ;; esac   # 판정
  v="$(q "SELECT @@general_log + (SELECT COUNT(*) FROM information_schema.plugins WHERE plugin_name LIKE '%audit%' AND plugin_status='ACTIVE')")"   # 일반 로그 또는 감사 플러그인
  if ! [[ "$v" =~ ^[0-9]+$ ]]; then r CD-05 MANUAL "로그 설정 조회 불가"; elif [ "$v" -gt 0 ]; then r CD-05 SAFE "접속 기록 기능 사용"; else r CD-05 VULNERABLE "일반 로그·감사 플러그인 미사용"; fi   # 판정
else                                                          # PostgreSQL 점검
  num CD-01 0 "trust 인증 규칙" "SELECT COUNT(*) FROM pg_hba_file_rules WHERE auth_method='trust'"   # 암호 없는 접속 규칙
  num CD-02 0 "전체 주소 허용 규칙" "SELECT COUNT(*) FROM pg_hba_file_rules WHERE address IN ('all','0.0.0.0','::')"   # 접속 출발지 무제한
  num CD-03 2 "superuser 역할" "SELECT COUNT(*) FROM pg_roles WHERE rolsuper"   # 최고 권한
  v="$(q "SHOW ssl")"                                         # TLS 설정
  case "$v" in on) r CD-04 SAFE "ssl=on(hostssl 강제 여부 추가 확인 권장)" ;; off) r CD-04 VULNERABLE "ssl=off" ;; *) r CD-04 MANUAL "ssl 확인 불가" ;; esac   # 판정
  v="$(q "SHOW log_connections")"                             # 접속 로그
  case "$v" in off|"") r CD-05 VULNERABLE "log_connections=off" ;; *) r CD-05 SAFE "log_connections 사용" ;; esac   # 판정
fi                                                            # 엔진 분기 끝
r CD-06 MANUAL "개인정보 컬럼 암호화를 담당자가 확인"          # 데이터 의미 판단 필요
r CD-07 MANUAL "백업·복구 시험 기록을 담당자가 확인"           # 운영 기록 필요
printf '{"meta":{"hostname":"%s","os":"%s","script_version":"2026.12"},"results":[%s]}\n' "$(hostname 2>/dev/null | tr -cd 'A-Za-z0-9._-')" "$ENGINE" "$ROWS"   # 최종 JSON
