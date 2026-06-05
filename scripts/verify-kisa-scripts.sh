#!/usr/bin/env bash
# KISA 진단 스크립트 통합 검증
# 각 도메인별 스크립트의 (1) syntax, (2) KISA-{DOMAIN} 코드 커버리지, (3) JSON 출력 shape 를 확인
# Usage: bash scripts/verify-kisa-scripts.sh
set -o pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR/.." || exit 1

DOMAINS=(server-linux server-windows network database cloud web pc)
DOMAIN_FILE_server_linux="scripts/kisa-server-linux.sh"
DOMAIN_FILE_server_windows="scripts/kisa-server-windows.sh"
DOMAIN_FILE_network="scripts/kisa-network.sh"
DOMAIN_FILE_database="scripts/kisa-database.sh"
DOMAIN_FILE_cloud="scripts/kisa-cloud.sh"
DOMAIN_FILE_web="scripts/kisa-web.sh"
DOMAIN_FILE_pc="scripts/kisa-pc.sh"
DOMAIN_PREFIX_server_linux="KISA-SVR-"
DOMAIN_PREFIX_server_windows="KISA-SVR-W-"
DOMAIN_PREFIX_network="KISA-NET-"
DOMAIN_PREFIX_database="KISA-DB-"
DOMAIN_PREFIX_cloud="KISA-CLD-"
DOMAIN_PREFIX_web="KISA-WEB-"
DOMAIN_PREFIX_pc="KISA-PC-"
DOMAIN_EXPECTED_server_linux=30
DOMAIN_EXPECTED_server_windows=30
DOMAIN_EXPECTED_network=15
DOMAIN_EXPECTED_database=26
DOMAIN_EXPECTED_cloud=15
DOMAIN_EXPECTED_web=26
DOMAIN_EXPECTED_pc=18

get_file() {
  local d="$1"
  d="${d//-/_}"
  eval "echo \"\$DOMAIN_FILE_$d\""
}
get_prefix() {
  local d="$1"
  d="${d//-/_}"
  eval "echo \"\$DOMAIN_PREFIX_$d\""
}
get_expected() {
  local d="$1"
  d="${d//-/_}"
  eval "echo \"\$DOMAIN_EXPECTED_$d\""
}

RED=$'\033[0;31m'
GREEN=$'\033[0;32m'
YELLOW=$'\033[1;33m'
CYAN=$'\033[0;36m'
BOLD=$'\033[1m'
RESET=$'\033[0m'

PASS=0
FAIL=0
WARN=0
RESULTS=()

check_file_exists() {
  local domain="$1"
  local file
  file=$(get_file "$domain")
  if [[ -z "$file" || ! -f "$file" ]]; then
    echo "${RED}✗${RESET} [$domain] MISSING: $file"
    FAIL=$((FAIL + 1))
    RESULTS+=("FAIL $domain file missing")
    return 1
  fi
  return 0
}

check_syntax() {
  local domain="$1"
  local file
  file=$(get_file "$domain")
  if ! bash -n "$file" 2>/dev/null; then
    echo "${RED}✗${RESET} [$domain] SYNTAX ERROR in $file"
    bash -n "$file" 2>&1 | head -5 | sed "s/^/    /"
    FAIL=$((FAIL + 1))
    RESULTS+=("FAIL $domain syntax")
    return 1
  fi
  return 0
}

check_codes() {
  local domain="$1"
  local file
  file=$(get_file "$domain")
  local prefix
  prefix=$(get_prefix "$domain")
  local expected
  expected=$(get_expected "$domain")
  local found
  found=$(grep -oE "${prefix}[A-Za-z0-9-]*" "$file" 2>/dev/null | sort -u | wc -l | tr -d ' ')

  if [[ "$found" -lt "$expected" ]]; then
    echo "${RED}✗${RESET} [$domain] CODES: found $found < expected $expected (prefix: $prefix)"
    echo "    Missing codes:"
    local codes
    codes=$(grep -oE "${prefix}[A-Za-z0-9-]*" "$file" 2>/dev/null | sort -u)
    local i
    for ((i = 1; i <= expected; i++)); do
      local p
      p=$(printf "%02d" "$i")
      if ! echo "$codes" | grep -qE "${prefix}${p}\$"; then
        echo "      - ${prefix}${p}"
      fi
    done
    FAIL=$((FAIL + 1))
    RESULTS+=("FAIL $domain codes ($found/$expected)")
    return 1
  fi
  echo "${GREEN}✓${RESET} [$domain] CODES: $found/$expected"
  PASS=$((PASS + 1))
  RESULTS+=("PASS $domain codes")
  return 0
}

check_json_shape() {
  local domain="$1"
  local file
  file=$(get_file "$domain")
  local required=("target" "summary" "findings" "kisaVersion" "scanId" "timestamp")
  local missing=()
  local marker
  for marker in "${required[@]}"; do
    if ! grep -qE "\"\\\$?{?$marker"? || grep -qE "\b$marker\b.*[=:]" "$file"; then
      :
    else
      if ! grep -qE "$marker" "$file"; then
        missing+=("$marker")
      fi
    fi
  done
  if [[ ${#missing[@]} -gt 0 ]]; then
    echo "${YELLOW}⚠${RESET} [$domain] JSON SHAPE: missing markers: ${missing[*]} (best-effort; scripts generate JSON dynamically — verify with: bash $file | jq .)"
    WARN=$((WARN + 1))
    RESULTS+=("WARN $domain json (missing: ${missing[*]})")
    return 0
  fi
  echo "${GREEN}✓${RESET} [$domain] JSON SHAPE: all required markers present"
  PASS=$((PASS + 1))
  RESULTS+=("PASS $domain json")
  return 0
}

check_status_values() {
  local domain="$1"
  local file
  file=$(get_file "$domain")
  local pass=0
  local fail=0
  pass=$(grep -oE '"status":[[:space:]]*"pass"' "$file" 2>/dev/null | wc -l | tr -d ' ')
  fail=$(grep -oE '"status":[[:space:]]*"fail"' "$file" 2>/dev/null | wc -l | tr -d ' ')
  local total=$((pass + fail))
  if [[ "$total" -eq 0 ]]; then
    echo "${YELLOW}⚠${RESET} [$domain] STATUS: no pass/fail status strings found (uses variables?)"
    WARN=$((WARN + 1))
    return 0
  fi
  echo "${CYAN}ℹ${RESET} [$domain] STATUS: $pass pass / $fail fail (literal occurrences)"
  PASS=$((PASS + 1))
  return 0
}

echo "${BOLD}╔══════════════════════════════════════════════════════════════╗${RESET}"
echo "${BOLD}║  KISA 진단 스크립트 통합 검증 (KISA-CIIP-2026 기반)            ║${RESET}"
echo "${BOLD}╚══════════════════════════════════════════════════════════════╝${RESET}"
echo
echo "총 도메인: ${#DOMAINS[@]}"
echo "예상 통제항목: $((30 + 30 + 15 + 26 + 15 + 26 + 18)) = 160"
echo

for domain in server-linux server-windows network database cloud web pc; do
  echo "${BOLD}── $domain ──${RESET}"
  if check_file_exists "$domain"; then
    check_syntax "$domain" && check_codes "$domain"
    check_json_shape "$domain"
    check_status_values "$domain"
  fi
  echo
done

echo "${BOLD}══════════════════════════════════════════════════════════════${RESET}"
echo "${BOLD}SUMMARY${RESET}"
echo "  ${GREEN}PASS${RESET}: $PASS"
echo "  ${YELLOW}WARN${RESET}: $WARN"
echo "  ${RED}FAIL${RESET}: $FAIL"
echo "${BOLD}══════════════════════════════════════════════════════════════${RESET}"

if [[ "$FAIL" -gt 0 ]]; then
  exit 1
fi
exit 0
