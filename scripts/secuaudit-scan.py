#!/usr/bin/env python3
"""
CERT SecuAudit 보안 진단 스크립트 v1.0
사용법: python3 secuaudit-scan.py [대상 도메인/IP]
출력: secuaudit-result-YYYYMMDD.json
"""

import sys
import json
import subprocess
import socket
import ssl
import re
from datetime import datetime
from urllib.request import Request, urlopen
from urllib.error import URLError, HTTPError

def check_port(host, port, timeout=2):
    """포트 개방 확인"""
    try:
        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        sock.settimeout(timeout)
        result = sock.connect_ex((host, port))
        sock.close()
        return result == 0
    except:
        return False

def check_ssl(host, port=443):
    """SSL/TLS 인증서 확인"""
    try:
        context = ssl.create_default_context()
        with context.wrap_socket(socket.socket(), server_hostname=host) as s:
            s.settimeout(3)
            s.connect((host, port))
            cert = s.getpeercert()
            return {"status": "valid", "cert": cert}
    except Exception as e:
        return {"status": "invalid", "error": str(e)}

def check_http_headers(host):
    """HTTP 보안 헤더 확인"""
    missing = []
    headers_to_check = {
        "strict-transport-security": "HSTS",
        "x-content-type-options": "X-Content-Type-Options",
        "x-frame-options": "X-Frame-Options",
        "content-security-policy": "CSP",
        "x-xss-protection": "X-XSS-Protection",
        "referrer-policy": "Referrer-Policy",
    }
    
    for protocol in ["https", "http"]:
        try:
            url = f"{protocol}://{host}"
            req = Request(url, method="HEAD")
            req.add_header("User-Agent", "CERT-SecuAudit-Scanner/1.0")
            resp = urlopen(req, timeout=5)
            resp_headers = {k.lower(): v for k, v in resp.getheaders()}
            
            for header_key, header_name in headers_to_check.items():
                if header_key not in resp_headers:
                    missing.append(header_name)
            break
        except:
            continue
    
    return missing

def scan_common_ports(host):
    """일반적인 포트 스캔"""
    ports = {
        22: ("SSH", "low"),
        21: ("FTP", "high"),
        23: ("Telnet", "critical"),
        25: ("SMTP", "medium"),
        80: ("HTTP", "low"),
        443: ("HTTPS", "low"),
        3306: ("MySQL", "high"),
        5432: ("PostgreSQL", "high"),
        6379: ("Redis", "critical"),
        8080: ("HTTP-Alt", "medium"),
        8443: ("HTTPS-Alt", "low"),
        27017: ("MongoDB", "critical"),
    }
    
    open_ports = {}
    for port, (service, severity) in ports.items():
        if check_port(host, port):
            open_ports[port] = {"service": service, "severity": severity}
    
    return open_ports

def generate_findings(ssl_result, missing_headers, open_ports):
    """취약점 findings 생성"""
    findings = []
    
    # SSL 체크
    if ssl_result["status"] != "valid":
        findings.append({
            "title": "SSL/TLS 미설정 또는 만료",
            "severity": "critical",
            "description": f"SSL 인증서가 없거나 유효하지 않습니다. ({ssl_result.get('error', 'unknown')})",
            "recommendation": "Let's Encrypt 또는 상용 SSL 인증서 설치. HTTPS 강제 리다이렉트 설정."
        })
    
    # 보안 헤더
    if missing_headers:
        severity = "high" if "HSTS" in missing_headers else "medium"
        findings.append({
            "title": "보안 헤더 누락",
            "severity": severity,
            "description": f"다음 보안 헤더가 설정되지 않았습니다: {', '.join(missing_headers)}",
            "recommendation": "웹서버(Nginx/Apache) 설정에 보안 헤더 추가. CSP, HSTS 필수 설정 권장."
        })
    
    # 개방 포트
    critical_ports = [p for p, info in open_ports.items() if info["severity"] == "critical"]
    high_ports = [p for p, info in open_ports.items() if info["severity"] == "high"]
    
    if critical_ports:
        findings.append({
            "title": "위험 포트 개방",
            "severity": "critical",
            "description": f"Telnet, Redis, MongoDB 등 위험한 포트가 개방되어 있습니다: {critical_ports}",
            "recommendation": "불필요한 서비스 즉시 중단. 방화벽으로 외부 접근 차단."
        })
    
    if high_ports:
        findings.append({
            "title": "고위험 포트 개방",
            "severity": "high",
            "description": f"FTP, DB 포트가 개방되어 있습니다: {high_ports}",
            "recommendation": "FTP 대신 SFTP 사용. DB 포트는 내부망에서만 접근 허용."
        })
    
    return findings

def calculate_score(findings):
    """보안 점수 계산"""
    score = 100
    for f in findings:
        if f["severity"] == "critical":
            score -= 15
        elif f["severity"] == "high":
            score -= 10
        elif f["severity"] == "medium":
            score -= 5
        elif f["severity"] == "low":
            score -= 3
    return max(0, score)

def main():
    if len(sys.argv) < 2:
        print("사용법: python3 secuaudit-scan.py <대상 도메인/IP>")
        sys.exit(1)
    
    target = sys.argv[1]
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    output_file = f"secuaudit-result-{timestamp}.json"
    
    print(f"🔒 CERT SecuAudit 보안 진단 스크립트 v1.0")
    print(f"🎯 대상: {target}")
    print(f"📅 일시: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print()
    
    # 1. SSL 체크
    print("[1/4] SSL/TLS 확인 중...")
    ssl_result = check_ssl(target)
    print(f"  SSL 상태: {ssl_result['status']}")
    
    # 2. HTTP 헤더 체크
    print("[2/4] HTTP 보안 헤더 확인 중...")
    missing_headers = check_http_headers(target)
    if missing_headers:
        print(f"  누락된 헤더: {', '.join(missing_headers)}")
    else:
        print("  모든 주요 보안 헤더 설정됨")
    
    # 3. 포트 스캔
    print("[3/4] 포트 스캔 중...")
    open_ports = scan_common_ports(target)
    if open_ports:
        for port, info in open_ports.items():
            print(f"  포트 {port} ({info['service']}) 개방 - 위험도: {info['severity']}")
    else:
        print("  개방된 포트 없음 (또는 스캔 불가)")
    
    # 4. 결과 생성
    print("[4/4] 결과 파일 생성 중...")
    findings = generate_findings(ssl_result, missing_headers, open_ports)
    score = calculate_score(findings)
    
    severity_counts = {"critical": 0, "high": 0, "medium": 0, "low": 0}
    for f in findings:
        severity_counts[f["severity"]] += 1
    
    result = {
        "version": "1.0",
        "target": target,
        "timestamp": datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ"),
        "scanner": "CERT SecuAudit Python Scanner v1.0",
        "summary": {
            "score": score,
            "critical": severity_counts["critical"],
            "high": severity_counts["high"],
            "medium": severity_counts["medium"],
            "low": severity_counts["low"]
        },
        "checks": {
            "ssl_status": ssl_result["status"],
            "open_ports": list(open_ports.keys()),
            "missing_headers": missing_headers
        },
        "findings": findings
    }
    
    with open(output_file, "w", encoding="utf-8") as f:
        json.dump(result, f, indent=2, ensure_ascii=False)
    
    print()
    print("✅ 진단 완료!")
    print(f"📊 보안 점수: {score}/100")
    print(f"🔴 Critical: {severity_counts['critical']} | 🟠 High: {severity_counts['high']} | 🟡 Medium: {severity_counts['medium']} | 🟢 Low: {severity_counts['low']}")
    print(f"📁 결과 파일: {output_file}")
    print()
    print("위 결과 파일을 CERT SecuAudit 플랫폼에 업로드하여 상세 분석 리포트를 받으세요.")

if __name__ == "__main__":
    main()
