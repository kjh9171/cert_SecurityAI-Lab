#!/usr/bin/env bash
# CERT SecurityAI Lab - CIS Kubernetes Benchmark audit
# SCRIPT_VERSION: CERT-CIS-K8S-2026.1
#
# READ-ONLY: only kubectl get/version, cat, grep, awk, ps are used.
# No resource is created, modified or deleted.
#
# Output: standard JSON on stdout
#   {"meta": {...}, "results": [{code, category, title, severity, status, evidence, remediation}]}
#
# Usage:
#   bash cert_cis_k8s_audit_2026.sh > k8s-result.json
#   (control-plane 설정 점검은 마스터 노드에서 실행하는 것을 권장)

set -u
export LC_ALL=C

SCRIPT_VERSION="CERT-CIS-K8S-2026.1"
HOSTNAME_VALUE="$(hostname 2>/dev/null || echo unknown)"
IP_VALUE="$(hostname -I 2>/dev/null | awk '{print $1}')"
[ -z "${IP_VALUE:-}" ] && IP_VALUE="unknown"
SCANNED_AT="$(date -Iseconds 2>/dev/null || date '+%Y-%m-%dT%H:%M:%S%z')"
K8S_VERSION="unknown"
if command -v kubectl >/dev/null 2>&1; then
  K8S_VERSION="$(kubectl version -o json 2>/dev/null | grep -o '"gitVersion"[[:space:]]*:[[:space:]]*"[^"]*"' | tail -1 | grep -o 'v[^"]*' || echo unknown)"
fi
OS_VALUE="Kubernetes ${K8S_VERSION}"

FIRST=1
json_escape() {
  awk 'BEGIN { ORS="" }
       {
         gsub(/\\/, "\\\\")
         gsub(/"/, "\\\"")
         gsub(/\t/, "\\t")
         gsub(/\r/, "")
         if (NR > 1) printf "\\n"
         print
       }'
}

emit() {
  local code="$1" category="$2" title="$3" severity="$4" status="$5" evidence="$6" remediation="$7"
  if [ "$FIRST" -eq 1 ]; then FIRST=0; else printf ',\n'; fi
  printf '    {"code":"%s","category":"%s","title":"%s","severity":"%s","status":"%s","evidence":"%s","remediation":"%s"}' \
    "$(printf '%s' "$code" | json_escape)" \
    "$(printf '%s' "$category" | json_escape)" \
    "$(printf '%s' "$title" | json_escape)" \
    "$(printf '%s' "$severity" | json_escape)" \
    "$(printf '%s' "$status" | json_escape)" \
    "$(printf '%s' "$evidence" | json_escape)" \
    "$(printf '%s' "$remediation" | json_escape)"
}

have_cmd() { command -v "$1" >/dev/null 2>&1; }
readable() { [ -f "$1" ] && [ -r "$1" ]; }

cat <<EOF
{
  "meta": {
    "hostname": "$(printf '%s' "$HOSTNAME_VALUE" | json_escape)",
    "ip": "$(printf '%s' "$IP_VALUE" | json_escape)",
    "os": "$(printf '%s' "$OS_VALUE" | json_escape)",
    "scanned_at": "$(printf '%s' "$SCANNED_AT" | json_escape)",
    "script_version": "$SCRIPT_VERSION"
  },
  "results": [
EOF

if ! have_cmd kubectl; then
  emit "K-00" "Kubernetes" "kubectl 실행 환경" "HIGH" "MANUAL" \
    "kubectl 명령을 찾지 못했습니다." \
    "kubeconfig가 구성된 관리 단말 또는 마스터 노드에서 실행하세요."
fi

apiserver_args="$(ps -ef 2>/dev/null | grep -E '[k]ube-apiserver' | head -1)"
kubelet_config="/var/lib/kubelet/config.yaml"
kubelet_args="$(ps -ef 2>/dev/null | grep -E '[k]ubelet ' | head -1)"

# ── K-01 API server anonymous-auth ─────────────────────────────────────────
k01_value="$(printf '%s' "$apiserver_args" | grep -o -- '--anonymous-auth=[^ ]*' | head -1 | cut -d= -f2)"
if [ -z "$apiserver_args" ]; then
  emit "K-01" "Kubernetes" "API 서버 익명 접근 비활성화" "CRITICAL" "MANUAL" \
    "kube-apiserver 프로세스를 찾지 못했습니다. (워커 노드이거나 권한 부족)" \
    "마스터 노드에서 재실행하거나 kubectl로 API 서버 구성을 확인하세요."
elif [ "$k01_value" = "false" ]; then
  emit "K-01" "Kubernetes" "API 서버 익명 접근 비활성화" "CRITICAL" "SAFE" \
    "--anonymous-auth=false" \
    "현재 양호합니다."
else
  emit "K-01" "Kubernetes" "API 서버 익명 접근 비활성화" "CRITICAL" "VULNERABLE" \
    "--anonymous-auth=${k01_value:-미설정(기본 true)}" \
    "kube-apiserver 설정에서 --anonymous-auth=false 를 적용하세요."
fi

# ── K-02 API server authorization-mode ────────────────────────────────────
k02_value="$(printf '%s' "$apiserver_args" | grep -o -- '--authorization-mode=[^ ]*' | head -1 | cut -d= -f2)"
if [ -z "$apiserver_args" ]; then
  emit "K-02" "Kubernetes" "API 서버 인가 모드 (RBAC)" "HIGH" "MANUAL" \
    "kube-apiserver 프로세스 없음" "마스터 노드에서 재실행하세요."
elif printf '%s' "$k02_value" | grep -qE 'RBAC|Node'; then
  emit "K-02" "Kubernetes" "API 서버 인가 모드 (RBAC)" "HIGH" "SAFE" \
    "--authorization-mode=${k02_value}" "RBAC/Node 인가가 활성화되어 있습니다."
else
  emit "K-02" "Kubernetes" "API 서버 인가 모드 (RBAC)" "HIGH" "VULNERABLE" \
    "--authorization-mode=${k02_value:-미설정(기본 AlwaysAllow)}" \
    "RBAC와 Node 인가를 활성화하세요."
fi

# ── K-03 API server audit logging ─────────────────────────────────────────
k03_audit="$(printf '%s' "$apiserver_args" | grep -o -- '--audit-log-path=[^ ]*\|--audit-policy-file=[^ ]*' | head -2 | tr '\n' ' ')"
if [ -z "$apiserver_args" ]; then
  emit "K-03" "Kubernetes" "API 서버 감사 로그" "HIGH" "MANUAL" "kube-apiserver 프로세스 없음" "마스터 노드에서 재실행하세요."
elif [ -n "$k03_audit" ]; then
  emit "K-03" "Kubernetes" "API 서버 감사 로그" "HIGH" "SAFE" "$k03_audit" "감사 정책과 로그 보존 기간을 확인하세요."
else
  emit "K-03" "Kubernetes" "API 서버 감사 로그" "HIGH" "VULNERABLE" \
    "감사 로그 설정 없음" "audit-policy-file과 audit-log-path를 설정하세요."
fi

# ── K-04 kubelet anonymous-auth ───────────────────────────────────────────
if readable "$kubelet_config"; then
  k04_lines="$(grep -nE 'anonymous:|enabled:' "$kubelet_config" 2>/dev/null | head -6)"
  if printf '%s' "$k04_lines" | grep -qE 'enabled:[[:space:]]*true'; then
    emit "K-04" "Kubernetes" "Kubelet 익명 인증 비활성화" "HIGH" "VULNERABLE" \
      "$(printf '%s' "$k04_lines" | tr '\n' ' ')" \
      "kubelet authentication.anonymous.enabled=false 로 설정하세요."
  else
    emit "K-04" "Kubernetes" "Kubelet 익명 인증 비활성화" "HIGH" "SAFE" \
      "$(printf '%s' "$k04_lines" | tr '\n' ' ')" "익명 인증이 비활성화되어 있습니다."
  fi
else
  emit "K-04" "Kubernetes" "Kubelet 익명 인증 비활성화" "HIGH" "MANUAL" \
    "$kubelet_config 읽기 불가" "kubelet 설정 파일 권한을 가진 계정으로 재실행하세요."
fi

# ── K-05 kubelet authorization-mode ───────────────────────────────────────
if readable "$kubelet_config"; then
  k05_mode="$(grep -A2 -i 'authorization:' "$kubelet_config" 2>/dev/null | grep -i 'mode:' | head -1)"
  if printf '%s' "$k05_mode" | grep -qi 'Webhook'; then
    emit "K-05" "Kubernetes" "Kubelet 인가 모드 (Webhook)" "HIGH" "SAFE" "$k05_mode" "현재 양호합니다."
  else
    emit "K-05" "Kubernetes" "Kubelet 인가 모드 (Webhook)" "HIGH" "VULNERABLE" \
      "${k05_mode:-mode 미설정(기본 AlwaysAllow)}" "authorization.mode=Webhook 으로 설정하세요."
  fi
else
  emit "K-05" "Kubernetes" "Kubelet 인가 모드 (Webhook)" "HIGH" "MANUAL" "$kubelet_config 읽기 불가" "수동 확인하세요."
fi

# ── K-06 API server insecure port ─────────────────────────────────────────
k06_value="$(printf '%s' "$apiserver_args" | grep -o -- '--insecure-port=[^ ]*' | head -1 | cut -d= -f2)"
if [ -z "$apiserver_args" ]; then
  emit "K-06" "Kubernetes" "API 서버 insecure port 비활성화" "CRITICAL" "MANUAL" "kube-apiserver 프로세스 없음" "마스터 노드에서 재실행하세요."
elif [ -z "$k06_value" ] || [ "$k06_value" = "0" ]; then
  emit "K-06" "Kubernetes" "API 서버 insecure port 비활성화" "CRITICAL" "SAFE" "--insecure-port=${k06_value:-0(기본)}" "현재 양호합니다."
else
  emit "K-06" "Kubernetes" "API 서버 insecure port 비활성화" "CRITICAL" "VULNERABLE" "--insecure-port=${k06_value}" "insecure port를 0으로 설정하세요."
fi

# ── K-07 etcd TLS ─────────────────────────────────────────────────────────
k07_tls="$(printf '%s' "$apiserver_args" | grep -o -- '--etcd-certfile=[^ ]*\|--etcd-keyfile=[^ ]*\|--etcd-cafile=[^ ]*' | head -3 | tr '\n' ' ')"
if [ -z "$apiserver_args" ]; then
  emit "K-07" "Kubernetes" "etcd 통신 암호화" "HIGH" "MANUAL" "kube-apiserver 프로세스 없음" "마스터 노드에서 재실행하세요."
elif [ -n "$k07_tls" ]; then
  emit "K-07" "Kubernetes" "etcd 통신 암호화" "HIGH" "SAFE" "$k07_tls" "etcd TLS가 설정되어 있습니다."
else
  emit "K-07" "Kubernetes" "etcd 통신 암호화" "HIGH" "VULNERABLE" "etcd TLS 인자 없음" "etcd client 인증서와 CA를 설정하세요."
fi

# ── K-08 NetworkPolicy / segmentation ────────────────────────────────────
if have_cmd kubectl; then
  k08_np="$(kubectl get networkpolicy -A --no-headers 2>/dev/null | wc -l | tr -d ' ')"
  k08_ns="$(kubectl get namespace --no-headers 2>/dev/null | wc -l | tr -d ' ')"
  if [ "${k08_np:-0}" -gt 0 ]; then
    emit "K-08" "Kubernetes" "네임스페이스 네트워크 분리" "MEDIUM" "SAFE" \
      "NetworkPolicy=${k08_np}건 / Namespace=${k08_ns}개" "네트워크 정책이 존재합니다. 적용 범위를 검토하세요."
  else
    emit "K-08" "Kubernetes" "네임스페이스 네트워크 분리" "MEDIUM" "VULNERABLE" \
      "NetworkPolicy=0건 / Namespace=${k08_ns}개" "네임스페이스별 default-deny NetworkPolicy를 적용하세요."
  fi
else
  emit "K-08" "Kubernetes" "네임스페이스 네트워크 분리" "MEDIUM" "MANUAL" "kubectl 없음" "kubectl 환경에서 재실행하세요."
fi

# ── K-09 Dashboard 노출 ──────────────────────────────────────────────────
if have_cmd kubectl; then
  k09_dash="$(kubectl get svc -A 2>/dev/null | grep -i 'kubernetes-dashboard' | head -3 | tr '\n' ' ')"
  if [ -n "$k09_dash" ]; then
    emit "K-09" "Kubernetes" "Kubernetes Dashboard 노출" "HIGH" "VULNERABLE" \
      "$k09_dash" "대시보드가 필요 없다면 제거하고, 필요하면 인증·IP 제한을 적용하세요."
  else
    emit "K-09" "Kubernetes" "Kubernetes Dashboard 노출" "HIGH" "SAFE" "대시보드 서비스 없음" "현재 양호합니다."
  fi
fi

# ── K-10 default service account token automount ─────────────────────────
if have_cmd kubectl; then
  k10_ns="$(kubectl get namespace -o jsonpath='{range .items[*]}{.metadata.name}{" "}{end}' 2>/dev/null | wc -w | tr -d ' ')"
  emit "K-10" "Kubernetes" "서비스 계정 토큰 자동 마운트 점검" "MEDIUM" "MANUAL" \
    "Namespace=${k10_ns}개 · 자동 마운트 정책은 워크로드별 수동 확인 필요" \
    "automountServiceAccountToken: false 를 기본 적용하고 필요한 워크로드만 허용하세요."
fi

printf '\n  ]\n}\n'
