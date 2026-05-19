// ============================================================
//  CERT Security Lab — SecuAudit 2.0 UX 프로토타입 (완전판)
//
//  페이지 구성:
//   ① 대시보드    : KPI 4개 + 자산 진단 현황 + 빠른 액션
//   ② 자산 관리   : 자산 카드 + 자산 유형별 스크립트 인라인 안내
//   ③ 서버 진단   : 5단계 위저드 (자산선택→스크립트→업로드→분석→완료)
//   ④ 운영명세서  : ISMS-P 102개 통제항목 웹 입력 (①~⑤ 5개 컬럼)
//   ⑤ 보고서      : 총평/상세분석/매트릭스·차트/ISMS-P 매핑 4탭
// ============================================================

import { useState, useEffect } from "react";

// ── lucide-react 아이콘 (Map은 JS 내장 Map과 충돌 방지로 MapIcon 별칭)
import {
    LayoutDashboard, Server, Activity, FileText, Download, Upload,
    CheckCircle, AlertCircle, AlertTriangle, Info, ChevronRight,
    Shield, Plus, Copy, BarChart2, List, Map as MapIcon,
    ClipboardList, ChevronDown, ChevronUp, Save, FileDown, Filter
} from "lucide-react";

// ── recharts 차트 컴포넌트
import {
    BarChart, Bar, PieChart, Pie, Cell,
    XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar
} from "recharts";

// ─────────────────────────────────────────────
// 1. 공통 상수 — 심각도 레이블·색상 매핑
// ─────────────────────────────────────────────
const SEV = {
    CRITICAL: { label: "치명", color: "#E24B4A", light: "#FCEBEB", dark: "#A32D2D" },
    HIGH: { label: "높음", color: "#EF9F27", light: "#FAEEDA", dark: "#854F0B" },
    MEDIUM: { label: "보통", color: "#378ADD", light: "#E6F1FB", dark: "#185FA5" },
    LOW: { label: "낮음", color: "#639922", light: "#EAF3DE", dark: "#3B6D11" },
};

// ─────────────────────────────────────────────
// 2. 자산 유형별 스크립트 메타 정보
//    — Linux·Windows·Network 각각 별도 스크립트 제공
// ─────────────────────────────────────────────
const SCRIPTS = {
    linux: { file: "certlab_linux_audit_v2.3.sh", scp: (ip) => `scp certlab_linux_audit_v2.3.sh user@${ip}:/tmp/`, cmd: "cd /tmp && sudo bash certlab_linux_audit_v2.3.sh", items: 647, output: "certlab_audit_result.json" },
    windows: { file: "certlab_windows_audit_v2.1.ps1", scp: (ip) => `Copy-Item certlab_windows_audit_v2.1.ps1 \\\\${ip}\\C$\\temp\\`, cmd: "cd C:\\temp; Set-ExecutionPolicy Bypass -Scope Process; .\\certlab_windows_audit_v2.1.ps1", items: 421, output: "certlab_audit_result.json" },
    network: { file: "certlab_network_audit_v1.5.sh", scp: (ip) => `scp certlab_network_audit_v1.5.sh admin@${ip}:/tmp/`, cmd: "cd /tmp && bash certlab_network_audit_v1.5.sh", items: 203, output: "certlab_audit_result.json" },
};

// ─────────────────────────────────────────────
// 3. 등록 자산 목업 데이터
// ─────────────────────────────────────────────
const ASSETS_DATA = [
    { id: 1, name: "prod-web-01", type: "linux", os: "CentOS 7.9", ip: "192.168.1.100", lastScan: "2026-05-15", score: 58, status: "done", critical: 3, high: 5, medium: 8, low: 4 },
    { id: 2, name: "prod-db-01", type: "linux", os: "Ubuntu 22.04 LTS", ip: "192.168.1.101", lastScan: "2026-05-14", score: 72, status: "done", critical: 1, high: 3, medium: 6, low: 7 },
    { id: 3, name: "win-ad-01", type: "windows", os: "Windows Server 2019", ip: "192.168.1.50", lastScan: null, score: null, status: "pending", critical: 0, high: 0, medium: 0, low: 0 },
];

// ─────────────────────────────────────────────
// 4. 취약점 상세 목업 (prod-web-01 기준)
// ─────────────────────────────────────────────
const VULNS = [
    { id: "LNX-ACCT-001", category: "계정관리", severity: "CRITICAL", item: "root 계정 비밀번호 복잡성 미흡", isms: "2.2.1", status: "미조치", fix: "minlen=8, ucredit=-1 설정" },
    { id: "LNX-NET-003", category: "네트워크", severity: "CRITICAL", item: "SSH root 로그인 허용", isms: "2.4.2", status: "미조치", fix: "PermitRootLogin no 설정" },
    { id: "LNX-ACCT-004", category: "계정관리", severity: "CRITICAL", item: "패스워드 최대 사용기간 미설정", isms: "2.2.1", status: "미조치", fix: "PASS_MAX_DAYS 90 설정" },
    { id: "LNX-SERV-001", category: "서비스", severity: "HIGH", item: "불필요 서비스 실행 (telnet·ftp)", isms: "4.1.1", status: "미조치", fix: "systemctl disable telnet vsftpd" },
    { id: "LNX-ACCT-003", category: "계정관리", severity: "HIGH", item: "계정 잠금 정책 미설정", isms: "2.1.1", status: "미조치", fix: "pam_faillock 모듈 설정" },
    { id: "LNX-LOG-002", category: "로그관리", severity: "MEDIUM", item: "감사 로그(auditd) 미설정", isms: "2.9.1", status: "미조치", fix: "auditd 서비스 활성화 및 규칙 설정" },
    { id: "LNX-FILE-001", category: "파일권한", severity: "MEDIUM", item: "/etc/shadow 권한 과다 (644)", isms: "3.1.1", status: "조치완료", fix: "chmod 000 /etc/shadow" },
    { id: "LNX-NET-001", category: "네트워크", severity: "MEDIUM", item: "방화벽 기본 차단 정책 미설정", isms: "2.4.1", status: "미조치", fix: "iptables -P INPUT DROP" },
    { id: "LNX-SERV-003", category: "서비스", severity: "LOW", item: "HTTP 서버 버전 정보 노출", isms: "4.1.2", status: "조치완료", fix: "ServerTokens Prod 설정" },
    { id: "LNX-LOG-001", category: "로그관리", severity: "LOW", item: "로그 보존 기간 미흡 (7일)", isms: "2.9.1", status: "미조치", fix: "logrotate 보존기간 90일로 변경" },
];

// ─────────────────────────────────────────────
// 5. 카테고리별 취약점 분포 (차트용)
// ─────────────────────────────────────────────
const CAT_DATA = [
    { name: "계정관리", CRITICAL: 2, HIGH: 1, MEDIUM: 0, LOW: 0 },
    { name: "네트워크", CRITICAL: 1, HIGH: 0, MEDIUM: 1, LOW: 0 },
    { name: "서비스", CRITICAL: 0, HIGH: 1, MEDIUM: 0, LOW: 1 },
    { name: "로그관리", CRITICAL: 0, HIGH: 0, MEDIUM: 1, LOW: 1 },
    { name: "파일권한", CRITICAL: 0, HIGH: 0, MEDIUM: 1, LOW: 0 },
];

// ─────────────────────────────────────────────
// 6. 심각도 분포 (도넛 차트용)
// ─────────────────────────────────────────────
const SEV_DATA = [
    { name: "치명", value: 3, color: "#E24B4A" },
    { name: "높음", value: 5, color: "#EF9F27" },
    { name: "보통", value: 8, color: "#378ADD" },
    { name: "낮음", value: 4, color: "#639922" },
];

// ─────────────────────────────────────────────
// 7. ISMS-P 통제항목 — 보고서 탭용 집계 데이터
// ─────────────────────────────────────────────
const ISMS_SUMMARY = [
    { control: "2.1.1", title: "정책의 유지관리", total: 3, pass: 1 },
    { control: "2.2.1", title: "주요 직무자 지정", total: 4, pass: 0 },
    { control: "2.4.1", title: "네트워크 접근", total: 4, pass: 2 },
    { control: "2.4.2", title: "원격접근 통제", total: 3, pass: 0 },
    { control: "2.9.1", title: "로그 및 접속기록 관리", total: 5, pass: 2 },
    { control: "3.1.1", title: "개인정보 수집 제한", total: 2, pass: 2 },
    { control: "4.1.1", title: "공개서버 보안", total: 3, pass: 1 },
    { control: "4.1.2", title: "전자거래 보안", total: 2, pass: 1 },
];

// ─────────────────────────────────────────────
// 8. ISMS-P 운영명세서 — 통제항목 마스터 데이터
//    Excel 시트의 분야→그룹→항목 3계층 구조를 그대로 반영
//    (1.관리체계 수립 및 운영 / 2.보호대책 요구사항 주요 항목)
// ─────────────────────────────────────────────
const ISMS_CONTROLS = [
    {
        domain: "1. 관리체계 수립 및 운영",
        groups: [
            {
                group: "1.1. 관리체계 기반 마련",
                items: [
                    { id: "1.1.1", title: "경영진의 참여", detail: "최고경영자는 정보보호 및 개인정보보호 관리체계의 수립과 운영활동 전반에 경영진의 참여와 의사결정을 통하여 그 활동을 이행하고, 독려할 수 있도록 적극적으로 참여하여야 한다." },
                    { id: "1.1.2", title: "최고책임자의 지정", detail: "최고경영자는 정보보호 업무를 총괄하는 정보보호 최고책임자와 개인정보보호 업무를 총괄하는 개인정보보호 최고책임자를 예산·인력 등 자원을 할당할 수 있는 임원급으로 지정하여야 한다." },
                    { id: "1.1.3", title: "조직 구성", detail: "최고경영자는 정보보호와 개인정보보호의 효과적 구현을 위한 실무조직, 조직 전반에 걸친 정보보호와 개인정보보호 관련 의사소통 및 효율적 추진을 위한 협의체 등을 구성하고 운영하여야 한다." },
                    { id: "1.1.4", title: "범위 설정", detail: "조직의 핵심 서비스와 개인정보 처리 현황 등을 고려하여 관리체계 범위를 설정하고, 관련된 서비스를 비롯하여 개인정보 처리 업무와 조직, 자산, 물리적 위치 등을 문서화하여야 한다." },
                    { id: "1.1.5", title: "정책 수립", detail: "정보보호와 개인정보보호 정책 및 시행문서를 수립·정비하고, 이때 조직의 정보보호와 개인정보보호 활동 전반을 위한 방향과 목적을 제시하여야 한다." },
                    { id: "1.1.6", title: "자원 할당", detail: "최고경영자는 정보보호와 개인정보보호 분야별 전문성을 갖춘 인력을 확보하고, 관련 예산 확보 및 효과적 집행을 위하여 최소 필요한 자원을 할당하여야 한다." },
                ],
            },
            {
                group: "1.2. 위험 관리",
                items: [
                    { id: "1.2.1", title: "정보자산 식별", detail: "조직의 업무특성에 따라 정보자산 분류기준을 수립하여 관리체계 범위 내 모든 정보자산을 식별·분류하고, 중요도를 산정한 후 그 목록을 최신으로 관리하여야 한다." },
                    { id: "1.2.2", title: "현황 및 흐름분석", detail: "관리체계 전 영역에 대한 정보서비스 및 개인정보 처리 현황을 분석하고 업무 절차와 흐름을 파악하여 문서화하여야 한다." },
                    { id: "1.2.3", title: "위험 평가", detail: "조직의 대내외 환경분석을 통해 유형별 위험분석을 수집하고 조직에 적합한 위험 평가 방법을 선정하여 관리체계 전 영역에 대한 위험을 주기적으로 평가하여야 한다." },
                    { id: "1.2.4", title: "보호대책 선정", detail: "위험 평가 결과에 따라 식별된 위험을 처리하기 위하여 조직에 적합한 보호대책을 선정하고, 보호대책의 우선순위와 일정·담당자 등을 포함한 이행계획을 수립하여야 한다." },
                ],
            },
            {
                group: "1.3. 관리체계 운영",
                items: [
                    { id: "1.3.1", title: "보호대책 구현", detail: "선정한 보호대책은 이행계획에 따라 효과적으로 구현하고, 경영진은 이행결과의 정확성과 효과성 여부를 확인하여야 한다." },
                    { id: "1.3.2", title: "보호대책 공유", detail: "보호대책의 실제 운영 또는 시행할 부서 및 담당자를 파악하여 관련 내용을 공유하고 교육하여야 한다." },
                    { id: "1.3.3", title: "운영현황 관리", detail: "조직이 수립한 관리체계에 따라 상시적 또는 정기적으로 수행하여야 하는 운영활동 및 수행 주기·담당자 등을 파악하여 일정별로 관리하여야 한다." },
                ],
            },
            {
                group: "1.4. 관리체계 점검 및 개선",
                items: [
                    { id: "1.4.1", title: "법적 요구사항 준수 검토", detail: "조직이 준수하여야 할 정보보호 및 개인정보보호 관련 법적 요구사항을 주기적으로 파악하여 규정에 반영하고, 준수 여부를 지속적으로 검토하여야 한다." },
                    { id: "1.4.2", title: "관리체계 점검", detail: "관리체계가 내부 정책 및 법적 요구사항에 따라 효과적으로 운영되고 있는지 독립된 부서 또는 외부 전문가에 의한 정기적 점검을 수행하여야 한다." },
                    { id: "1.4.3", title: "관리체계 개선", detail: "법적 요구사항 준수도 및 관리체계 점검을 통해 식별된 관리체계상의 문제점에 대한 근본적인 원인을 분석하고 재발 방지 대책을 수립·이행하여야 한다." },
                ],
            },
        ],
    },
    {
        domain: "2. 보호대책 요구사항",
        groups: [
            {
                group: "2.1. 정책, 조직, 자산 관리",
                items: [
                    { id: "2.1.1", title: "정책의 유지관리", detail: "정보보호 및 개인정보보호 관련 정책과 시행문서는 법령 및 규제, 상위 조직 및 관련 기관 정책과의 연계성을 고려하여 주기적으로 검토하고 필요시 개정하여야 한다." },
                    { id: "2.1.2", title: "조직의 유지관리", detail: "조직의 각 구성원에게 정보보호 및 개인정보보호 관련 역할 및 책임을 할당하고, 그 활동을 평가할 수 있는 체계를 마련하여야 한다." },
                    { id: "2.1.3", title: "정보자산 관리", detail: "정보자산의 용도와 중요도에 따른 취급 절차 및 보호대책을 수립·이행하고, 자산별 책임소재를 명확히 정의하여야 한다." },
                ],
            },
            {
                group: "2.2. 인적 보안",
                items: [
                    { id: "2.2.1", title: "주요 직무자 지정 및 관리", detail: "개인정보 및 중요정보의 취급이나 주요 시스템 접근 등 주요 직무의 기준과 관련 직무자를 지정하여 최소한의 접근 권한만을 부여하고 별도로 관리하여야 한다." },
                    { id: "2.2.2", title: "직무 분리", detail: "권한 오남용 등으로 인한 잠재적인 피해 예방을 위하여 직무 분리 기준을 수립하고 적용하여야 한다." },
                    { id: "2.2.3", title: "보안 서약", detail: "정보자산을 취급하거나 접근권한이 부여된 임직원·임시직원·외부자 등이 내부 보안정책 준수 및 적절한 정보자산 보호를 위한 서약을 이행하여야 한다." },
                    { id: "2.2.4", title: "인식제고 및 교육훈련", detail: "임직원 및 외부자가 조직의 관리체계 정책을 이해하고 준수할 수 있도록 연간 인식 제고 및 교육훈련 계획을 수립하고 교육을 실시하여야 한다." },
                    { id: "2.2.5", title: "퇴직 및 직무변경 관리", detail: "퇴직 및 직무변경 시 이사·정보보호·개인정보보호·IT 등 관련 부서별 이해관계자가 참여하는 절차를 수립하여 접근권한 회수, 계정 삭제, 보안 서약서 징구 등을 이행하여야 한다." },
                ],
            },
            {
                group: "2.3. 외부자 보안",
                items: [
                    { id: "2.3.1", title: "외부자 현황 관리", detail: "업무의 일부 또는 전부를 외부에 위탁하거나 외부 시설 및 서비스를 이용하는 경우 그 현황을 파악하고 위탁 업무의 성격에 따른 보안 위험을 평가하여야 한다." },
                    { id: "2.3.2", title: "외부자 계약 시 보안", detail: "외부 서비스를 이용하거나 외부자에게 업무를 위탁하는 경우 정보보호 및 개인정보보호 요구사항을 계약서에 반영하고 이행 여부를 확인하여야 한다." },
                    { id: "2.3.3", title: "외부자 보안 이행 관리", detail: "외부자가 계약서에서 요구한 보안 요구사항에 따라 업무를 수행하는지 여부를 주기적으로 점검하고 미흡한 사항은 개선을 요구하여야 한다." },
                    { id: "2.3.4", title: "외부자 계약 변경 및 만료", detail: "외부자 업무 범위의 변경, 계약 만료 및 그에 따른 담당자 변경 시 정보 유출 또는 침해 사고를 예방할 수 있도록 관련 자산 및 계정 정보 등을 회수·삭제하여야 한다." },
                ],
            },
            {
                group: "2.4. 물리 보안",
                items: [
                    { id: "2.4.1", title: "보호구역 지정", detail: "물리적 보호가 필요한 전산실, 통신실, 보안구역 등을 보호구역으로 지정하고 중요도와 특성을 고려하여 보호구역의 범위와 보안 수준을 설정하여야 한다." },
                    { id: "2.4.2", title: "출입통제", detail: "보호구역은 인가된 사람만이 출입할 수 있도록 출입통제 절차를 수립하고 출입 이력을 주기적으로 검토하여야 한다." },
                    { id: "2.4.3", title: "정보시스템 보호", detail: "정보시스템은 환경적 위협과 유해요소, 비인가 접근 등으로부터 보호하기 위하여 물리적 보호대책을 마련하여야 한다." },
                ],
            },
        ],
    },
];

// ─────────────────────────────────────────────
// 9. 운영명세서 초기 데이터 생성 함수
//    — 모든 항목을 빈 상태로 초기화하되 일부는 샘플 데이터 pre-populate
// ─────────────────────────────────────────────
function buildInitialOpState() {
    const state = {};
    // 모든 통제항목을 순회하며 빈 상태 객체 생성
    ISMS_CONTROLS.forEach((domain) => {
        domain.groups.forEach((group) => {
            group.items.forEach((item) => {
                state[item.id] = {
                    status: "",  // Y | N | NA | "" (미입력)
                    opDetail: "",  // ③ 운영현황 (또는 미선택사유)
                    relDoc: "",  // ④ 관련문서
                    evidence: "",  // ⑤ 기록 (증적자료)
                };
            });
        });
    });
    // 데모용 샘플 데이터 일부 채워넣기
    Object.assign(state, {
        "1.1.1": { status: "Y", opDetail: "정보보호 위원회를 분기 1회 개최하여 경영진이 의사결정에 직접 참여하고 있음. 회의록 및 결재문서 보관.", relDoc: "정보보호 관리체계 운영 지침 3.1절", evidence: "정보보호위원회 회의록 2026-Q1" },
        "1.1.2": { status: "Y", opDetail: "CTO를 정보보호 최고책임자(CISO)로, 법무팀장을 CPO로 지정하여 임원급 책임체계 구성.", relDoc: "정보보호 정책서 2.1절", evidence: "CISO 지정 공문 2026-01-03" },
        "1.1.3": { status: "N", opDetail: "전담 정보보호 조직 미구성. 위험관리 평가 결과 연내 보안팀 신설 예정.", relDoc: "-", evidence: "-" },
        "1.1.5": { status: "Y", opDetail: "정보보호 정책서 및 개인정보처리방침 수립, 2026년 1월 전 직원 공지.", relDoc: "정보보호 정책서 v2.1, 시행세칙 v1.3", evidence: "정책 배포 메일 2026-01-10" },
        "1.2.1": { status: "Y", opDetail: "정보자산 분류기준 수립 및 전체 정보자산 목록 유지·관리. 연 2회 갱신 수행.", relDoc: "정보자산 관리 절차서", evidence: "정보자산 목록 v2026.1" },
        "1.2.3": { status: "Y", opDetail: "연 1회 위험 평가 수행 (ISRAM 방법론). 2026년 3월 수행 완료.", relDoc: "위험평가 절차서", evidence: "2026년 위험평가 결과보고서" },
        "2.1.1": { status: "Y", opDetail: "정보보호 정책 및 지침을 연 1회 이상 검토하고, 법령 개정 시 즉시 반영.", relDoc: "정책 검토 절차서 1.2절", evidence: "정책 검토 회의록 2026-01" },
        "2.2.1": { status: "Y", opDetail: "시스템 관리자, 개인정보취급자 등 주요 직무자 지정 및 접근권한 최소화 적용.", relDoc: "접근통제 정책 2.3절", evidence: "주요직무자 현황표 2026-05" },
        "2.2.3": { status: "Y", opDetail: "임직원 및 외부 협력사 직원 전원에게 입사 시 보안 서약서 징구.", relDoc: "보안서약서 양식 v1.1", evidence: "보안서약서 수령 목록 2026" },
        "2.4.1": { status: "Y", opDetail: "전산실(IDC 코로케이션)을 보호구역으로 지정하고 출입 제한 운영 중.", relDoc: "물리보안 정책 3.1절", evidence: "보호구역 지정 현황도 2026" },
    });
    return state;
}

// ─────────────────────────────────────────────
// 10. 보안 점수 색상 계산 유틸
// ─────────────────────────────────────────────
function scoreColor(score) {
    if (score < 60) return "#E24B4A";
    if (score < 75) return "#EF9F27";
    return "#639922";
}

// ─────────────────────────────────────────────
// 11. 심각도 뱃지 묶음 컴포넌트
// ─────────────────────────────────────────────
function SevBadges({ a }) {
    return (
        <div style={{ display: "flex", gap: "4px" }}>
            {a.critical > 0 && <span style={{ fontSize: "10px", padding: "1px 5px", borderRadius: "3px", background: "#FCEBEB", color: "#A32D2D", fontWeight: 500 }}>C:{a.critical}</span>}
            {a.high > 0 && <span style={{ fontSize: "10px", padding: "1px 5px", borderRadius: "3px", background: "#FAEEDA", color: "#854F0B", fontWeight: 500 }}>H:{a.high}</span>}
            {a.medium > 0 && <span style={{ fontSize: "10px", padding: "1px 5px", borderRadius: "3px", background: "#E6F1FB", color: "#185FA5", fontWeight: 500 }}>M:{a.medium}</span>}
        </div>
    );
}

// ─────────────────────────────────────────────
// GAP 분석 데이터를 위한 목업
// ─────────────────────────────────────────────
const GAP_SUMMARY_DATA = [
    { cat: "관리체계", domain: "1. 관리체계 기반 마련", total: 18, y: 18, p: 0, n: 0, na: 0, score: 100 },
    { cat: "관리체계", domain: "2. 위험관리", total: 16, y: 16, p: 0, n: 0, na: 0, score: 100 },
    { cat: "관리체계", domain: "3. 관리체계 운영", total: 6, y: 6, p: 0, n: 0, na: 0, score: 100 },
    { cat: "관리체계", domain: "4. 관리체계 점검 및 개선", total: 8, y: 8, p: 0, n: 0, na: 0, score: 100 },
    { cat: "보호 대책", domain: "5. 정책, 조직, 자산관리", total: 10, y: 10, p: 0, n: 0, na: 0, score: 100 },
    { cat: "보호 대책", domain: "6. 인적보안", total: 22, y: 22, p: 0, n: 0, na: 0, score: 100 },
    { cat: "보호 대책", domain: "7. 외부자보안", total: 6, y: 6, p: 0, n: 0, na: 0, score: 100 },
    { cat: "보호 대책", domain: "8. 물리보안", total: 19, y: 19, p: 0, n: 0, na: 0, score: 100 },
    { cat: "보호 대책", domain: "9. 인증 및 권한관리", total: 15, y: 14, p: 1, n: 0, na: 0, score: 97 },
    { cat: "보호 대책", domain: "10. 접근통제", total: 27, y: 26, p: 1, n: 0, na: 0, score: 96 },
    { cat: "보호 대책", domain: "11. 암호화 적용", total: 8, y: 6, p: 2, n: 0, na: 0, score: 88 },
    { cat: "보호 대책", domain: "12. 정보시스템 도입 및 개발보안", total: 21, y: 21, p: 0, n: 0, na: 0, score: 100 },
    { cat: "보호 대책", domain: "13. 시스템 및 서비스 운영관리", total: 29, y: 28, p: 1, n: 0, na: 0, score: 98 },
    { cat: "보호 대책", domain: "14. 시스템 및 서비스 보안관리", total: 35, y: 35, p: 0, n: 0, na: 0, score: 100 },
    { cat: "보호 대책", domain: "15. 사고예방 및 대응", total: 18, y: 18, p: 0, n: 0, na: 0, score: 100 },
    { cat: "보호 대책", domain: "16. 재해복구", total: 5, y: 5, p: 0, n: 0, na: 0, score: 100 }
];

const GAP_RECENT_ISSUES = [
    { domain: "9. 인증 및 권한관리", control: "9.2.1 최소 권한 원칙 적용", status: "P", issue: "일부 시스템에 과도한 권한 부여 사례 존재", remediation: "권한 리뷰 프로세스 강화", interviewee: "김보안 차장" },
    { domain: "10. 접근통제", control: "10.3.2 세션 타임아웃 설정", status: "P", issue: "일부 웹 서비스 세션 타임아웃 미적용", remediation: "세션 타임아웃 정책 적용", interviewee: "이네트 과장" },
    { domain: "11. 암호화 적용", control: "11.2.1 중요 정보 암호화 저장", status: "P", issue: "일부 DB 테이블 암호화 미적용", remediation: "DB 암호화 적용 확대", interviewee: "박DB 주임" }
];

const GAP_DETAIL_DATA = [
    {
        cat: "관리체계 (4개 영역)", count: 48, y: 48, p: 0, n: 0, na: 0, score: 100,
        items: []
    },
    {
        cat: "보호 대책 (12개 영역)", count: 215, y: 212, p: 3, n: 0, na: 0, score: 99,
        items: [
            { code: "9.2.1", title: "최소 권한 원칙 적용", eval: "P", issue: "일부 시스템에 과도한 권한 부여 사례 존재", remediation: "권한 리뷰 프로세스 강화", interviewee: "김보안 차장", evidence: "권한부여현황.xlsx" },
            { code: "10.3.2", title: "세션 타임아웃 설정", eval: "P", issue: "일부 웹 서비스 세션 타임아웃 미적용", remediation: "세션 타임아웃 정책 적용", interviewee: "이네트 과장", evidence: "웹서비스설정.docx" },
            { code: "11.2.1", title: "중요 정보 암호화 저장", eval: "P", issue: "일부 DB 테이블 암호화 미적용", remediation: "DB 암호화 적용 확대", interviewee: "박DB 주임", evidence: "테이블명세서.pdf" }
        ]
    }
];

// ─────────────────────────────────────────────
// 12. 메인 앱 컴포넌트
//     — 페이지 라우팅 + 진단 위저드 전역 상태 + 운영명세서 상태 관리
// ─────────────────────────────────────────────
export default function App() {
    const [page, setPage] = useState("dashboard");
    const [diagStep, setDiagStep] = useState(0);
    const [selectedAsset, setSelectedAsset] = useState(null);
    const [analyzing, setAnalyzing] = useState(false);
    const [progress, setProgress] = useState(0);

    // 운영명세서 전체 항목 상태 (항목ID → {status, opDetail, relDoc, evidence})
    const [opState, setOpState] = useState(() => buildInitialOpState());

    // 운영명세서 항목 업데이트 헬퍼
    const updateOp = (id, field, value) => {
        setOpState((prev) => ({ ...prev, [id]: { ...prev[id], [field]: value } }));
    };

    // AI 분석 진행 시뮬레이션 (60ms 틱마다 2% 증가)
    useEffect(() => {
        if (!analyzing) return;
        const timer = setInterval(() => {
            setProgress((p) => {
                if (p >= 100) { clearInterval(timer); setAnalyzing(false); setDiagStep(4); return 100; }
                return p + 2;
            });
        }, 60);
        return () => clearInterval(timer);
    }, [analyzing]);

    // 자산 진단 시작 — 위저드 1단계(스크립트)부터 시작
    const startDiagnosis = (asset) => {
        setSelectedAsset(asset);
        setDiagStep(1);
        setPage("diagnosis");
        setProgress(0);
    };

    // 파일 업로드 완료 → 분석 시작
    const handleUpload = () => { setDiagStep(3); setProgress(0); setAnalyzing(true); };

    return (
        <div style={{ display: "flex", minHeight: "700px", fontFamily: "var(--font-sans)", fontSize: "13px" }}>
            <Sidebar page={page} setPage={(p) => { setPage(p); if (p === "diagnosis") setDiagStep(0); }} />
            <main style={{ flex: 1, background: "var(--color-background-tertiary)", padding: "20px", overflow: "auto", minWidth: 0 }}>
                {page === "dashboard" && <DashboardPage startDiagnosis={startDiagnosis} setPage={setPage} />}
                {page === "assets" && <AssetsPage startDiagnosis={startDiagnosis} />}
                {page === "diagnosis" && (
                    <DiagnosisPage
                        step={diagStep} setStep={setDiagStep}
                        asset={selectedAsset} setAsset={setSelectedAsset}
                        onUpload={handleUpload} analyzing={analyzing}
                        progress={progress} setPage={setPage}
                    />
                )}
                {page === "operations" && <OperationsPage opState={opState} updateOp={updateOp} />}
                {page === "report" && <ReportPage />}
                {page === "gap-analysis" && <GapAnalysisPage />}
            </main>
        </div>
    );
}

// ─────────────────────────────────────────────
// 13. 사이드바 — 5개 메뉴 (운영명세서 추가)
// ─────────────────────────────────────────────
function Sidebar({ page, setPage }) {
    const NAV = [
        { id: "dashboard", Icon: LayoutDashboard, label: "대시보드" },
        { id: "assets", Icon: Server, label: "자산 관리" },
        { id: "diagnosis", Icon: Activity, label: "서버 진단" },
        { id: "operations", Icon: ClipboardList, label: "운영명세서" },
        { id: "report", Icon: FileText, label: "보고서" },
        { id: "gap-analysis", Icon: BarChart2, label: "Gap 분석" },
    ];
    return (
        <nav style={{ width: "188px", flexShrink: 0, background: "var(--color-background-primary)", borderRight: "0.5px solid var(--color-border-tertiary)", display: "flex", flexDirection: "column" }}>
            <div style={{ padding: "14px 16px", borderBottom: "0.5px solid var(--color-border-tertiary)", display: "flex", alignItems: "center", gap: "8px" }}>
                <Shield size={18} style={{ color: "var(--color-text-info)", flexShrink: 0 }} />
                <div>
                    <div style={{ fontWeight: 500, fontSize: "13px" }}>CERT Security Lab</div>
                    <div style={{ fontSize: "10px", color: "var(--color-text-tertiary)" }}>SecuAudit v2.0</div>
                </div>
            </div>
            {NAV.map(({ id, Icon, label }) => {
                const active = page === id;
                return (
                    <button key={id} onClick={() => setPage(id)}
                        style={{ display: "flex", alignItems: "center", gap: "8px", padding: "10px 16px", border: "none", borderLeft: `2px solid ${active ? "var(--color-border-info)" : "transparent"}`, background: active ? "var(--color-background-info)" : "transparent", color: active ? "var(--color-text-info)" : "var(--color-text-secondary)", cursor: "pointer", fontSize: "13px", fontWeight: active ? 500 : 400, width: "100%", textAlign: "left" }}>
                        <Icon size={14} />{label}
                    </button>
                );
            })}
            <div style={{ marginTop: "auto", padding: "12px 16px", borderTop: "0.5px solid var(--color-border-tertiary)", fontSize: "11px", color: "var(--color-text-tertiary)" }}>
                <div>플랜: STANDARD</div><div>진단 잔여: 무제한</div>
            </div>
        </nav>
    );
}

// ─────────────────────────────────────────────
// 14. 대시보드 페이지
// ─────────────────────────────────────────────
function DashboardPage({ startDiagnosis, setPage }) {
    const kpis = [
        { label: "등록 자산", value: "3", sub: "서버 3대", color: "var(--color-text-primary)" },
        { label: "이번 달 진단", value: "5", sub: "전월 대비 +2", color: "var(--color-text-success)" },
        { label: "미조치 취약점", value: "18", sub: "치명 3건 포함", color: "var(--color-text-danger)" },
        { label: "ISMS-P 준수율", value: "62%", sub: "전월 대비 +4%", color: "var(--color-text-warning)" },
    ];
    return (
        <div>
            <h2 style={{ margin: "0 0 18px", fontWeight: 500, fontSize: "18px" }}>대시보드</h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "10px", marginBottom: "16px" }}>
                {kpis.map((k) => (
                    <div key={k.label} style={{ background: "var(--color-background-secondary)", borderRadius: "var(--border-radius-md)", padding: "14px" }}>
                        <div style={{ fontSize: "11px", color: "var(--color-text-secondary)", marginBottom: "4px" }}>{k.label}</div>
                        <div style={{ fontSize: "22px", fontWeight: 500, color: k.color }}>{k.value}</div>
                        <div style={{ fontSize: "10px", color: "var(--color-text-tertiary)", marginTop: "2px" }}>{k.sub}</div>
                    </div>
                ))}
            </div>
            <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "14px 16px", marginBottom: "12px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                    <div style={{ fontWeight: 500 }}>자산 진단 현황</div>
                    <button onClick={() => setPage("assets")} style={{ fontSize: "11px", border: "none", background: "none", color: "var(--color-text-info)", cursor: "pointer" }}>전체 보기</button>
                </div>
                {ASSETS_DATA.map((a) => (
                    <div key={a.id} style={{ display: "flex", alignItems: "center", gap: "10px", padding: "8px 0", borderTop: "0.5px solid var(--color-border-tertiary)" }}>
                        <Server size={13} style={{ color: "var(--color-text-secondary)", flexShrink: 0 }} />
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 500, fontSize: "12px" }}>{a.name}</div>
                            <div style={{ fontSize: "10px", color: "var(--color-text-secondary)" }}>{a.os} · {a.ip}</div>
                        </div>
                        {a.status === "done" ? (
                            <>
                                <div style={{ fontWeight: 500, color: scoreColor(a.score), fontSize: "15px", minWidth: "34px", textAlign: "right" }}>{a.score}</div>
                                <SevBadges a={a} />
                                <button onClick={() => startDiagnosis(a)} style={{ fontSize: "10px", padding: "2px 7px", border: "0.5px solid var(--color-border-secondary)", borderRadius: "var(--border-radius-md)", background: "transparent", color: "var(--color-text-secondary)", cursor: "pointer" }}>재진단</button>
                            </>
                        ) : (
                            <button onClick={() => startDiagnosis(a)} style={{ fontSize: "11px", padding: "3px 9px", border: "0.5px solid var(--color-border-info)", borderRadius: "var(--border-radius-md)", background: "var(--color-background-info)", color: "var(--color-text-info)", cursor: "pointer", fontWeight: 500 }}>진단 시작</button>
                        )}
                    </div>
                ))}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <QuickCard Icon={Activity} title="서버 진단 시작" desc="스크립트 다운로드 → 업로드" onClick={() => setPage("diagnosis")} />
                <QuickCard Icon={ClipboardList} title="운영명세서 작성" desc="ISMS-P 통제항목 온라인 입력" onClick={() => setPage("operations")} />
            </div>
        </div>
    );
}
function QuickCard({ Icon, title, desc, onClick }) {
    return (
        <button onClick={onClick} style={{ display: "flex", alignItems: "center", gap: "12px", padding: "12px 14px", background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", cursor: "pointer", textAlign: "left", width: "100%" }}>
            <div style={{ padding: "7px", background: "var(--color-background-info)", borderRadius: "8px", color: "var(--color-text-info)", flexShrink: 0 }}><Icon size={15} /></div>
            <div>
                <div style={{ fontWeight: 500, fontSize: "12px", marginBottom: "2px" }}>{title}</div>
                <div style={{ fontSize: "10px", color: "var(--color-text-secondary)" }}>{desc}</div>
            </div>
        </button>
    );
}

// ─────────────────────────────────────────────
// 15. 자산 관리 페이지 — 자산 유형별 스크립트 인라인 안내
// ─────────────────────────────────────────────
function AssetsPage({ startDiagnosis }) {
    const [showAdd, setShowAdd] = useState(false);
    return (
        <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "18px" }}>
                <h2 style={{ margin: 0, fontWeight: 500, fontSize: "18px" }}>자산 관리</h2>
                <button onClick={() => setShowAdd(true)} style={{ display: "flex", alignItems: "center", gap: "5px", padding: "6px 12px", border: "0.5px solid var(--color-border-info)", borderRadius: "var(--border-radius-md)", background: "var(--color-background-info)", color: "var(--color-text-info)", cursor: "pointer", fontWeight: 500, fontSize: "12px" }}>
                    <Plus size={13} /> 자산 추가
                </button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {ASSETS_DATA.map((a) => <AssetCard key={a.id} asset={a} onStart={startDiagnosis} />)}
            </div>
            {showAdd && <AddAssetModal onClose={() => setShowAdd(false)} />}
        </div>
    );
}

function AssetCard({ asset, onStart }) {
    const [scriptOpen, setScriptOpen] = useState(false);
    const [copied, setCopied] = useState("");
    const script = SCRIPTS[asset.type];
    const typeStyle = { linux: { bg: "#E1F5EE", color: "#0F6E56", label: "Linux" }, windows: { bg: "#E6F1FB", color: "#185FA5", label: "Windows" }, network: { bg: "#FAEEDA", color: "#854F0B", label: "Network" } }[asset.type];
    const handleCopy = (id) => { setCopied(id); setTimeout(() => setCopied(""), 1500); };
    return (
        <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "14px 16px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <div style={{ width: "34px", height: "34px", borderRadius: "8px", background: typeStyle.bg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <Server size={16} style={{ color: typeStyle.color }} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <span style={{ fontWeight: 500, fontSize: "13px" }}>{asset.name}</span>
                        <span style={{ fontSize: "9px", padding: "1px 5px", borderRadius: "10px", background: typeStyle.bg, color: typeStyle.color, fontWeight: 500 }}>{typeStyle.label}</span>
                    </div>
                    <div style={{ fontSize: "10px", color: "var(--color-text-secondary)" }}>{asset.os} · {asset.ip}</div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    {asset.status === "done" && <div style={{ fontWeight: 500, color: scoreColor(asset.score), fontSize: "14px" }}>{asset.score}점</div>}
                    <button onClick={() => setScriptOpen(!scriptOpen)} style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "11px", padding: "3px 8px", border: `0.5px solid ${scriptOpen ? "var(--color-border-info)" : "var(--color-border-secondary)"}`, borderRadius: "var(--border-radius-md)", background: scriptOpen ? "var(--color-background-info)" : "transparent", color: scriptOpen ? "var(--color-text-info)" : "var(--color-text-secondary)", cursor: "pointer" }}>
                        <Download size={11} /> 스크립트
                    </button>
                    <button onClick={() => onStart(asset)} style={{ fontSize: "11px", padding: "3px 9px", border: `0.5px solid ${asset.status === "pending" ? "var(--color-border-info)" : "var(--color-border-tertiary)"}`, borderRadius: "var(--border-radius-md)", background: asset.status === "pending" ? "var(--color-background-info)" : "transparent", color: asset.status === "pending" ? "var(--color-text-info)" : "var(--color-text-secondary)", cursor: "pointer", fontWeight: asset.status === "pending" ? 500 : 400 }}>
                        {asset.status === "pending" ? "진단 시작" : "재진단"}
                    </button>
                </div>
            </div>
            {scriptOpen && (
                <div style={{ marginTop: "12px", padding: "12px", background: "var(--color-background-tertiary)", borderRadius: "var(--border-radius-md)", fontSize: "12px" }}>
                    <StepRow n="1" title="스크립트 다운로드">
                        <div style={{ display: "flex", alignItems: "center", gap: "6px", padding: "5px 8px", background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-md)", fontFamily: "var(--font-mono)", fontSize: "11px" }}>
                            <span style={{ flex: 1 }}>{script.file}</span>
                            <Download size={12} style={{ color: "var(--color-text-info)", cursor: "pointer" }} />
                        </div>
                    </StepRow>
                    <StepRow n="2" title="서버에 전송">
                        <DarkCode color="#34d399" cmd={script.scp(asset.ip)} id="scp" copied={copied} onCopy={handleCopy} />
                    </StepRow>
                    <StepRow n="3" title="스크립트 실행 (관리자 권한)">
                        <DarkCode color="#60a5fa" cmd={script.cmd} id="run" copied={copied} onCopy={handleCopy} />
                    </StepRow>
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "var(--color-text-secondary)", fontSize: "10px" }}>
                        <CheckCircle size={11} style={{ color: "var(--color-text-success)", flexShrink: 0 }} />
                        {script.items}개 항목 점검 후 <code style={{ fontFamily: "var(--font-mono)", background: "var(--color-background-primary)", padding: "1px 4px", borderRadius: "3px" }}>{script.output}</code> 생성
                    </div>
                </div>
            )}
            {asset.status === "done" && !scriptOpen && (
                <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "8px", paddingTop: "8px", borderTop: "0.5px solid var(--color-border-tertiary)" }}>
                    <SevBadges a={asset} />
                    <span style={{ fontSize: "10px", color: "var(--color-text-tertiary)", marginLeft: "auto" }}>최근 진단: {asset.lastScan}</span>
                </div>
            )}
        </div>
    );
}
function StepRow({ n, title, children }) {
    return (
        <div style={{ display: "flex", gap: "8px", marginBottom: "8px" }}>
            <div style={{ width: "18px", height: "18px", borderRadius: "50%", background: "var(--color-background-info)", color: "var(--color-text-info)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "10px", fontWeight: 500, flexShrink: 0, marginTop: "1px" }}>{n}</div>
            <div style={{ flex: 1 }}>
                <div style={{ fontSize: "10px", color: "var(--color-text-secondary)", marginBottom: "4px" }}>{title}</div>
                {children}
            </div>
        </div>
    );
}
function DarkCode({ color, cmd, id, copied, onCopy }) {
    return (
        <div style={{ position: "relative", fontFamily: "var(--font-mono)", padding: "6px 28px 6px 8px", background: "#111827", color, borderRadius: "var(--border-radius-md)", fontSize: "11px", wordBreak: "break-all" }}>
            {cmd}
            <button onClick={() => onCopy(id)} style={{ position: "absolute", right: "6px", top: "6px", border: "none", background: "none", cursor: "pointer", color: copied === id ? "#34d399" : color, padding: 0 }}>
                {copied === id ? <CheckCircle size={12} /> : <Copy size={12} />}
            </button>
        </div>
    );
}
function AddAssetModal({ onClose }) {
    return (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.35)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 200 }}>
            <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "20px", width: "300px" }}>
                <div style={{ fontWeight: 500, marginBottom: "14px" }}>새 자산 등록</div>
                {[{ label: "자산명", ph: "prod-web-02" }, { label: "IP 주소", ph: "192.168.1.xxx" }].map((f) => (
                    <div key={f.label} style={{ marginBottom: "10px" }}>
                        <label style={{ display: "block", fontSize: "11px", color: "var(--color-text-secondary)", marginBottom: "4px" }}>{f.label}</label>
                        <input placeholder={f.ph} style={{ width: "100%", boxSizing: "border-box" }} />
                    </div>
                ))}
                <div style={{ marginBottom: "14px" }}>
                    <label style={{ display: "block", fontSize: "11px", color: "var(--color-text-secondary)", marginBottom: "4px" }}>자산 유형</label>
                    <select style={{ width: "100%" }}><option>Linux 서버</option><option>Windows 서버</option><option>네트워크 장비</option></select>
                </div>
                <div style={{ display: "flex", gap: "8px" }}>
                    <button onClick={onClose} style={{ flex: 1, padding: "8px", border: "0.5px solid var(--color-border-secondary)", borderRadius: "var(--border-radius-md)", background: "transparent", cursor: "pointer" }}>취소</button>
                    <button onClick={onClose} style={{ flex: 1, padding: "8px", border: "0.5px solid var(--color-border-info)", borderRadius: "var(--border-radius-md)", background: "var(--color-background-info)", color: "var(--color-text-info)", cursor: "pointer", fontWeight: 500 }}>등록</button>
                </div>
            </div>
        </div>
    );
}

// ─────────────────────────────────────────────
// 16. 서버 진단 위저드 — 5단계
// ─────────────────────────────────────────────
function DiagnosisPage({ step, setStep, asset, setAsset, onUpload, analyzing, progress, setPage }) {
    const STEPS = ["자산 선택", "스크립트", "결과 업로드", "AI 분석", "완료"];
    return (
        <div>
            <h2 style={{ margin: "0 0 20px", fontWeight: 500, fontSize: "18px" }}>서버 진단</h2>
            {/* 진행 단계 표시 바 */}
            <div style={{ display: "flex", alignItems: "flex-start", marginBottom: "24px" }}>
                {STEPS.map((s, i) => (
                    <div key={i} style={{ display: "flex", alignItems: "center", flex: 1 }}>
                        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "4px" }}>
                            <div style={{ width: "26px", height: "26px", borderRadius: "50%", border: `2px solid ${i <= step ? "var(--color-border-info)" : "var(--color-border-tertiary)"}`, background: i < step ? "var(--color-background-info)" : "var(--color-background-primary)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                {i < step ? <CheckCircle size={13} style={{ color: "var(--color-text-info)" }} /> : <span style={{ fontSize: "11px", fontWeight: 500, color: i === step ? "var(--color-text-info)" : "var(--color-text-tertiary)" }}>{i + 1}</span>}
                            </div>
                            <span style={{ fontSize: "9px", color: i <= step ? "var(--color-text-info)" : "var(--color-text-tertiary)", fontWeight: i === step ? 500 : 400, textAlign: "center", whiteSpace: "nowrap" }}>{s}</span>
                        </div>
                        {i < STEPS.length - 1 && <div style={{ flex: 1, height: "1px", background: i < step ? "var(--color-border-info)" : "var(--color-border-tertiary)", margin: "0 4px", marginBottom: "18px" }} />}
                    </div>
                ))}
            </div>
            {step === 0 && <DiagStep0 onSelect={(a) => { setAsset(a); setStep(1); }} />}
            {step === 1 && asset && <DiagStep1 asset={asset} onNext={() => setStep(2)} />}
            {step === 2 && asset && <DiagStep2 asset={asset} onUpload={onUpload} />}
            {step === 3 && <DiagStep3 progress={progress} />}
            {step === 4 && <DiagStep4 asset={asset} setPage={setPage} />}
        </div>
    );
}
function DiagStep0({ onSelect }) {
    return (
        <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "18px" }}>
            <div style={{ fontWeight: 500, marginBottom: "4px" }}>진단 대상 자산 선택</div>
            <div style={{ fontSize: "11px", color: "var(--color-text-secondary)", marginBottom: "14px" }}>자산 유형에 맞는 스크립트를 자동으로 안내합니다.</div>
            {ASSETS_DATA.map((a) => (
                <button key={a.id} onClick={() => onSelect(a)} style={{ display: "flex", alignItems: "center", gap: "10px", padding: "10px 12px", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-md)", background: "transparent", cursor: "pointer", width: "100%", marginBottom: "6px", textAlign: "left" }}>
                    <Server size={14} style={{ color: "var(--color-text-secondary)", flexShrink: 0 }} />
                    <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 500, fontSize: "12px" }}>{a.name}</div>
                        <div style={{ fontSize: "10px", color: "var(--color-text-secondary)" }}>{a.os} · {a.ip}</div>
                    </div>
                    {a.status === "done" ? <span style={{ fontSize: "10px", color: "var(--color-text-tertiary)" }}>최근: {a.lastScan}</span> : <span style={{ fontSize: "10px", padding: "1px 6px", background: "var(--color-background-warning)", color: "var(--color-text-warning)", borderRadius: "3px" }}>미진단</span>}
                    <ChevronRight size={13} style={{ color: "var(--color-text-tertiary)" }} />
                </button>
            ))}
        </div>
    );
}
function DiagStep1({ asset, onNext }) {
    const script = SCRIPTS[asset.type];
    const [copied, setCopied] = useState("");
    return (
        <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "18px" }}>
            <div style={{ fontWeight: 500, marginBottom: "2px" }}>스크립트 다운로드 — <span style={{ color: "var(--color-text-info)" }}>{asset.name}</span></div>
            <div style={{ fontSize: "11px", color: "var(--color-text-secondary)", marginBottom: "18px" }}>{asset.type === "linux" ? "Linux 서버용" : "Windows Server용"} · {script.items}개 항목</div>
            <StepRow n="1" title="스크립트 파일 다운로드">
                <div style={{ display: "flex", alignItems: "center", gap: "6px", padding: "7px 10px", background: "var(--color-background-tertiary)", borderRadius: "var(--border-radius-md)", fontFamily: "var(--font-mono)", fontSize: "11px" }}>
                    <span style={{ flex: 1 }}>{script.file}</span>
                    <button style={{ display: "flex", alignItems: "center", gap: "3px", fontSize: "10px", padding: "2px 7px", border: "0.5px solid var(--color-border-info)", borderRadius: "4px", background: "var(--color-background-info)", color: "var(--color-text-info)", cursor: "pointer", fontWeight: 500 }}><Download size={10} /> 다운로드</button>
                </div>
            </StepRow>
            <StepRow n="2" title="서버에 전송"><DarkCode color="#34d399" cmd={script.scp(asset.ip)} id="scp" copied={copied} onCopy={(id) => { setCopied(id); setTimeout(() => setCopied(""), 1500); }} /></StepRow>
            <StepRow n="3" title="실행 (관리자 권한)"><DarkCode color="#60a5fa" cmd={script.cmd} id="run" copied={copied} onCopy={(id) => { setCopied(id); setTimeout(() => setCopied(""), 1500); }} /></StepRow>
            <StepRow n="4" title="결과 파일 확인">
                <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11px", color: "var(--color-text-secondary)" }}>
                    <CheckCircle size={12} style={{ color: "var(--color-text-success)", flexShrink: 0 }} />
                    <code style={{ fontFamily: "var(--font-mono)", background: "var(--color-background-tertiary)", padding: "1px 4px", borderRadius: "3px" }}>{script.output}</code> 파일 생성 확인
                </div>
            </StepRow>
            <button onClick={onNext} style={{ marginTop: "14px", width: "100%", padding: "10px", border: "0.5px solid var(--color-border-info)", borderRadius: "var(--border-radius-md)", background: "var(--color-background-info)", color: "var(--color-text-info)", cursor: "pointer", fontWeight: 500, fontSize: "13px", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}>
                실행 완료 · 결과 파일 업로드로 이동 <ChevronRight size={14} />
            </button>
        </div>
    );
}
function DiagStep2({ asset, onUpload }) {
    const [dragging, setDragging] = useState(false);
    const [file, setFile] = useState(null);
    const script = SCRIPTS[asset.type];
    return (
        <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "18px" }}>
            <div style={{ fontWeight: 500, marginBottom: "4px" }}>결과 파일 업로드</div>
            <div style={{ fontSize: "11px", color: "var(--color-text-secondary)", marginBottom: "16px" }}>스크립트 실행 후 생성된 <code style={{ fontFamily: "var(--font-mono)", background: "var(--color-background-tertiary)", padding: "1px 4px", borderRadius: "3px" }}>{script.output}</code> 파일을 업로드하세요</div>
            <div onDragOver={(e) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(e) => { e.preventDefault(); setDragging(false); setFile({ name: e.dataTransfer.files[0]?.name || script.output }); }} onClick={() => { if (!file) setFile({ name: script.output }); }} style={{ border: `1px dashed ${dragging ? "var(--color-border-info)" : "var(--color-border-secondary)"}`, borderRadius: "var(--border-radius-lg)", padding: "28px 16px", textAlign: "center", cursor: "pointer", background: dragging ? "var(--color-background-info)" : "transparent", marginBottom: "12px" }}>
                {file ? (
                    <div><CheckCircle size={26} style={{ color: "var(--color-text-success)", margin: "0 auto 8px", display: "block" }} /><div style={{ fontWeight: 500, fontSize: "13px", marginBottom: "2px" }}>{file.name}</div><div style={{ fontSize: "11px", color: "var(--color-text-secondary)" }}>파일 선택 완료</div></div>
                ) : (
                    <div><Upload size={26} style={{ color: "var(--color-text-tertiary)", margin: "0 auto 8px", display: "block" }} /><div style={{ fontWeight: 500, fontSize: "13px", marginBottom: "4px" }}>파일을 드래그하거나 클릭하여 선택</div><div style={{ fontSize: "11px", color: "var(--color-text-secondary)" }}>.json · 최대 100MB</div></div>
                )}
            </div>
            <div style={{ display: "flex", gap: "6px", fontSize: "11px", color: "var(--color-text-secondary)", background: "var(--color-background-secondary)", padding: "8px 10px", borderRadius: "var(--border-radius-md)", marginBottom: "14px" }}>
                <Info size={12} style={{ color: "var(--color-text-info)", flexShrink: 0, marginTop: "1px" }} />
                분석 완료 즉시 파기 · TLS 1.3 암호화 전송
            </div>
            <button onClick={onUpload} disabled={!file} style={{ width: "100%", padding: "10px", border: "0.5px solid var(--color-border-info)", borderRadius: "var(--border-radius-md)", background: file ? "var(--color-background-info)" : "var(--color-background-tertiary)", color: file ? "var(--color-text-info)" : "var(--color-text-tertiary)", cursor: file ? "pointer" : "not-allowed", fontWeight: 500, fontSize: "13px" }}>
                AI 분석 시작
            </button>
        </div>
    );
}
function DiagStep3({ progress }) {
    const msg = progress < 20 ? "파일 파싱 및 데이터 검증 중..." : progress < 40 ? "647개 항목 취약점 분류 중..." : progress < 60 ? "KISA 기술적 취약점 가이드 매핑 중..." : progress < 80 ? "ISMS-P 통제항목 연계 분석 중..." : "AI 분석 보고서 생성 중...";
    return (
        <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "40px 20px", textAlign: "center" }}>
            <div style={{ width: "48px", height: "48px", borderRadius: "50%", background: "var(--color-background-info)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}><Activity size={22} style={{ color: "var(--color-text-info)" }} /></div>
            <div style={{ fontWeight: 500, fontSize: "16px", marginBottom: "4px" }}>AI 분석 진행 중</div>
            <div style={{ fontSize: "12px", color: "var(--color-text-secondary)", marginBottom: "24px" }}>{msg}</div>
            <div style={{ background: "var(--color-background-secondary)", borderRadius: "4px", height: "6px", maxWidth: "380px", margin: "0 auto 8px", overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${progress}%`, background: "var(--color-background-info)", borderRadius: "4px", transition: "width 0.08s linear" }} />
            </div>
            <div style={{ fontSize: "12px", color: "var(--color-text-tertiary)" }}>{Math.round(progress)}%</div>
        </div>
    );
}
function DiagStep4({ asset, setPage }) {
    return (
        <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "32px 20px", textAlign: "center" }}>
            <CheckCircle size={38} style={{ color: "var(--color-text-success)", margin: "0 auto 12px", display: "block" }} />
            <div style={{ fontWeight: 500, fontSize: "16px", marginBottom: "6px" }}>분석 완료</div>
            <div style={{ fontSize: "12px", color: "var(--color-text-secondary)", marginBottom: "20px" }}>{asset?.name || "prod-web-01"} · 보안 점수 <strong style={{ color: "#E24B4A" }}>58점</strong></div>
            <div style={{ display: "flex", justifyContent: "center", gap: "8px", marginBottom: "24px" }}>
                {[["치명", 3, "#FCEBEB", "#A32D2D"], ["높음", 5, "#FAEEDA", "#854F0B"], ["보통", 8, "#E6F1FB", "#185FA5"], ["낮음", 4, "#EAF3DE", "#3B6D11"]].map(([l, v, bg, c]) => (
                    <div key={l} style={{ padding: "6px 12px", borderRadius: "var(--border-radius-md)", background: bg, textAlign: "center" }}>
                        <div style={{ fontWeight: 500, color: c, fontSize: "16px" }}>{v}</div>
                        <div style={{ fontSize: "10px", color: c }}>{l}</div>
                    </div>
                ))}
            </div>
            <button onClick={() => setPage("report")} style={{ padding: "10px 24px", border: "0.5px solid var(--color-border-info)", borderRadius: "var(--border-radius-md)", background: "var(--color-background-info)", color: "var(--color-text-info)", cursor: "pointer", fontWeight: 500, fontSize: "14px", display: "inline-flex", alignItems: "center", gap: "6px" }}>
                <FileText size={14} /> 상세 보고서 보기
            </button>
        </div>
    );
}

// ═══════════════════════════════════════════════════════════════
// 17. 운영명세서 페이지 — 핵심 신규 기능
//
//  구조: ISMS-P Excel 5열 (①운영여부 ②인증구분 ③운영현황 ④관련문서 ⑤기록)
//        → 웹 아코디언 UI 변환
//  흐름:
//   ① KPI 요약 상단 (전체/Y/N/N·A/미입력/완성률)
//   ② 인증구분 탭 (ISMS | ISMS-P | ISMS&ISMS-P)
//   ③ 분야별 섹션 헤더 (접을 수 있는 도메인 그룹)
//   ④ 항목 행 (접힘 상태: 항목번호+제목+운영여부 토글+완성도)
//   ⑤ 항목 행 펼침 상태: 상세내용 + ③운영현황/④관련문서/⑤기록 텍스트 입력
// ═══════════════════════════════════════════════════════════════
function OperationsPage({ opState, updateOp }) {
    // 현재 선택된 인증 구분 탭
    const [certTab, setCertTab] = useState("ISMS-P");

    // 분야별 섹션 접힘/펼침 상태 (도메인명 → boolean)
    const [collapsed, setCollapsed] = useState({});
    const toggleDomain = (domain) => setCollapsed((p) => ({ ...p, [domain]: !p[domain] }));

    // 현재 펼쳐진 항목 행 (항목 ID → boolean)
    const [expanded, setExpanded] = useState({});
    const toggleItem = (id) => setExpanded((p) => ({ ...p, [id]: !p[id] }));

    // 운영여부 필터 (ALL / Y / N / NA / EMPTY)
    const [statusFilter, setStatusFilter] = useState("ALL");

    // 자동저장 완료 표시 (입력 직후 2초)
    const [savedId, setSavedId] = useState("");
    const markSaved = (id) => { setSavedId(id); setTimeout(() => setSavedId(""), 2000); };

    // ── 전체 항목 집계: 완성률 KPI 계산
    const allItems = ISMS_CONTROLS.flatMap((d) => d.groups.flatMap((g) => g.items));
    const total = allItems.length;
    const countY = allItems.filter((i) => opState[i.id]?.status === "Y").length;
    const countN = allItems.filter((i) => opState[i.id]?.status === "N").length;
    const countNA = allItems.filter((i) => opState[i.id]?.status === "NA").length;
    const countEmpty = allItems.filter((i) => !opState[i.id]?.status).length;
    // 완성률 = 운영현황까지 입력 완료한 항목 비율
    const done = allItems.filter((i) => opState[i.id]?.status && opState[i.id]?.opDetail).length;
    const rate = Math.round((done / total) * 100);

    // ── 필터 적용: 운영여부 필터에 맞는 항목 ID 집합
    const visibleIds = new Set(
        statusFilter === "ALL" ? allItems.map((i) => i.id)
            : statusFilter === "Y" ? allItems.filter((i) => opState[i.id]?.status === "Y").map((i) => i.id)
                : statusFilter === "N" ? allItems.filter((i) => opState[i.id]?.status === "N").map((i) => i.id)
                    : statusFilter === "NA" ? allItems.filter((i) => opState[i.id]?.status === "NA").map((i) => i.id)
                        : allItems.filter((i) => !opState[i.id]?.status).map((i) => i.id)
    );

    return (
        <div>
            {/* ── 헤더 영역 */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                <div>
                    <h2 style={{ margin: "0 0 2px", fontWeight: 500, fontSize: "18px" }}>운영명세서</h2>
                    <div style={{ fontSize: "11px", color: "var(--color-text-secondary)" }}>ISMS 정보보호 및 개인정보보호 관리체계 운영명세서</div>
                </div>
                {/* 엑셀 내보내기 버튼 (데모) */}
                <button style={{ display: "flex", alignItems: "center", gap: "5px", padding: "6px 12px", border: "0.5px solid var(--color-border-secondary)", borderRadius: "var(--border-radius-md)", background: "transparent", cursor: "pointer", fontSize: "12px" }}>
                    <FileDown size={13} /> Excel 내보내기
                </button>
            </div>

            {/* ── KPI 요약 카드 6열 */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(6, minmax(0, 1fr))", gap: "8px", marginBottom: "14px" }}>
                {[
                    { label: "전체 항목", value: total, color: "var(--color-text-primary)", bg: "var(--color-background-secondary)" },
                    { label: "운영 (Y)", value: countY, color: "#3B6D11", bg: "#EAF3DE" },
                    { label: "미운영 (N)", value: countN, color: "#A32D2D", bg: "#FCEBEB" },
                    { label: "해당없음", value: countNA, color: "#854F0B", bg: "#FAEEDA" },
                    { label: "미입력", value: countEmpty, color: "#5F5E5A", bg: "var(--color-background-secondary)" },
                    { label: "완성률", value: `${rate}%`, color: rate >= 70 ? "#3B6D11" : rate >= 40 ? "#854F0B" : "#A32D2D", bg: "var(--color-background-secondary)" },
                ].map((k) => (
                    <div key={k.label} style={{ background: k.bg, borderRadius: "var(--border-radius-md)", padding: "10px 10px 8px" }}>
                        <div style={{ fontSize: "10px", color: "var(--color-text-secondary)", marginBottom: "3px" }}>{k.label}</div>
                        <div style={{ fontWeight: 500, fontSize: "18px", color: k.color }}>{k.value}</div>
                    </div>
                ))}
            </div>

            {/* ── 전체 완성률 프로그레스 바 */}
            <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "10px 14px", marginBottom: "12px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "5px" }}>
                    <span style={{ fontSize: "11px", color: "var(--color-text-secondary)" }}>운영현황 입력 완성률 ({done}/{total})</span>
                    <span style={{ fontSize: "11px", fontWeight: 500, color: rate >= 70 ? "#3B6D11" : "#854F0B" }}>{rate}%</span>
                </div>
                <div style={{ height: "6px", background: "var(--color-background-secondary)", borderRadius: "3px", overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${rate}%`, background: rate >= 70 ? "#639922" : "#EF9F27", borderRadius: "3px", transition: "width 0.3s" }} />
                </div>
            </div>

            {/* ── 인증구분 탭 (ISMS / ISMS-P / ISMS&ISMS-P) */}
            <div style={{ display: "flex", gap: "2px", background: "var(--color-background-secondary)", padding: "3px", borderRadius: "var(--border-radius-lg)", width: "fit-content", marginBottom: "10px" }}>
                {["ISMS", "ISMS-P", "ISMS&ISMS-P"].map((t) => (
                    <button key={t} onClick={() => setCertTab(t)} style={{ padding: "5px 12px", border: "none", borderRadius: "var(--border-radius-md)", background: certTab === t ? "var(--color-background-primary)" : "transparent", color: certTab === t ? "var(--color-text-primary)" : "var(--color-text-secondary)", cursor: "pointer", fontSize: "12px", fontWeight: certTab === t ? 500 : 400 }}>
                        {t}{certTab === t && t === "ISMS-P" && " ★"}
                    </button>
                ))}
            </div>

            {/* ── 운영여부 필터 + 작성요령 안내 토글 */}
            <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "12px" }}>
                <span style={{ fontSize: "11px", color: "var(--color-text-secondary)", flexShrink: 0 }}>운영여부 필터:</span>
                {[
                    { id: "ALL", label: `전체 (${total})` },
                    { id: "Y", label: `Y (${countY})` },
                    { id: "N", label: `N (${countN})` },
                    { id: "NA", label: `N/A (${countNA})` },
                    { id: "EMPTY", label: `미입력 (${countEmpty})` },
                ].map(({ id, label }) => (
                    <button key={id} onClick={() => setStatusFilter(id)} style={{ padding: "2px 9px", border: `0.5px solid ${statusFilter === id ? "var(--color-border-info)" : "var(--color-border-tertiary)"}`, borderRadius: "20px", background: statusFilter === id ? "var(--color-background-info)" : "transparent", color: statusFilter === id ? "var(--color-text-info)" : "var(--color-text-secondary)", cursor: "pointer", fontSize: "10px", fontWeight: statusFilter === id ? 500 : 400 }}>
                        {label}
                    </button>
                ))}
            </div>

            {/* ── 컬럼 헤더 (테이블 헤더 역할) */}
            <div style={{ display: "grid", gridTemplateColumns: "52px 1fr 92px 50px 20px", gap: "0 8px", padding: "6px 12px", background: "var(--color-background-secondary)", borderRadius: "var(--border-radius-md)", marginBottom: "6px" }}>
                <span style={{ fontSize: "10px", color: "var(--color-text-secondary)", fontWeight: 500 }}>항목번호</span>
                <span style={{ fontSize: "10px", color: "var(--color-text-secondary)", fontWeight: 500 }}>항목명</span>
                <span style={{ fontSize: "10px", color: "var(--color-text-secondary)", fontWeight: 500, textAlign: "center" }}>① 운영여부</span>
                <span style={{ fontSize: "10px", color: "var(--color-text-secondary)", fontWeight: 500, textAlign: "center" }}>완성도</span>
                <span />
            </div>

            {/* ── 분야별 섹션 + 항목 아코디언 */}
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {ISMS_CONTROLS.map((domain) => {
                    // 이 분야에 표시할 항목이 있는지 확인 (필터 적용 후)
                    const hasVisible = domain.groups.some((g) => g.items.some((i) => visibleIds.has(i.id)));
                    if (!hasVisible) return null;
                    const isDomainCollapsed = collapsed[domain.domain];
                    return (
                        <div key={domain.domain} style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", overflow: "hidden" }}>
                            {/* 분야 섹션 헤더 (클릭으로 접기/펼치기) */}
                            <button
                                onClick={() => toggleDomain(domain.domain)}
                                style={{ display: "flex", alignItems: "center", gap: "8px", width: "100%", padding: "10px 14px", border: "none", background: "var(--color-background-secondary)", cursor: "pointer", textAlign: "left" }}
                            >
                                {isDomainCollapsed ? <ChevronRight size={13} style={{ color: "var(--color-text-secondary)", flexShrink: 0 }} /> : <ChevronDown size={13} style={{ color: "var(--color-text-secondary)", flexShrink: 0 }} />}
                                <span style={{ fontWeight: 500, fontSize: "12px" }}>{domain.domain}</span>
                                {/* 이 분야의 Y/N/NA 완성도 미니 요약 */}
                                <div style={{ display: "flex", gap: "4px", marginLeft: "auto" }}>
                                    {(["Y", "N", "NA"]).map((s) => {
                                        const cnt = domain.groups.flatMap((g) => g.items).filter((i) => opState[i.id]?.status === s).length;
                                        if (cnt === 0) return null;
                                        const sc = { Y: ["#EAF3DE", "#3B6D11"], N: ["#FCEBEB", "#A32D2D"], NA: ["#FAEEDA", "#854F0B"] }[s];
                                        return <span key={s} style={{ fontSize: "9px", padding: "1px 5px", borderRadius: "8px", background: sc[0], color: sc[1] }}>{s}:{cnt}</span>;
                                    })}
                                </div>
                            </button>

                            {/* 분야 내 그룹 및 항목 목록 */}
                            {!isDomainCollapsed && domain.groups.map((group) => {
                                const groupVisible = group.items.some((i) => visibleIds.has(i.id));
                                if (!groupVisible) return null;
                                return (
                                    <div key={group.group}>
                                        {/* 그룹 소헤더 */}
                                        <div style={{ padding: "6px 14px 6px 28px", borderTop: "0.5px solid var(--color-border-tertiary)", fontSize: "11px", color: "var(--color-text-secondary)", fontWeight: 500, background: "var(--color-background-tertiary)" }}>
                                            {group.group}
                                        </div>
                                        {/* 항목 행 목록 */}
                                        {group.items.map((item) => {
                                            if (!visibleIds.has(item.id)) return null;
                                            const op = opState[item.id] || {};
                                            const isExp = expanded[item.id]; // 이 항목이 펼쳐져 있는지
                                            // 완성도 점 3개: ③운영현황/④관련문서/⑤기록 각각 입력 여부
                                            const dots = [!!op.opDetail, !!op.relDoc, !!op.evidence];
                                            return (
                                                <div key={item.id} style={{ borderTop: "0.5px solid var(--color-border-tertiary)" }}>
                                                    {/* ── 항목 행 (접힘 상태) ── */}
                                                    <div
                                                        onClick={() => toggleItem(item.id)}
                                                        style={{ display: "grid", gridTemplateColumns: "52px 1fr 92px 50px 20px", gap: "0 8px", alignItems: "center", padding: "8px 14px", cursor: "pointer", background: isExp ? "var(--color-background-info)" : "transparent" }}
                                                    >
                                                        {/* 항목번호 */}
                                                        <span style={{ fontFamily: "var(--font-mono)", fontSize: "11px", color: "var(--color-text-info)", fontWeight: 500 }}>{item.id}</span>
                                                        {/* 항목명 (자동저장 표시 포함) */}
                                                        <div style={{ display: "flex", alignItems: "center", gap: "5px", minWidth: 0 }}>
                                                            <span style={{ fontSize: "12px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.title}</span>
                                                            {savedId === item.id && <span style={{ fontSize: "9px", color: "var(--color-text-success)", flexShrink: 0 }}>저장됨</span>}
                                                        </div>
                                                        {/* ① 운영여부 Y/N/N·A 3-토글 버튼 (클릭이 아코디언으로 버블링 방지) */}
                                                        <div onClick={(e) => e.stopPropagation()} style={{ display: "flex", gap: "2px" }}>
                                                            {[["Y", "운영", "#EAF3DE", "#3B6D11", "#639922"], ["N", "미운영", "#FCEBEB", "#A32D2D", "#E24B4A"], ["NA", "해당없음", "#FAEEDA", "#854F0B", "#EF9F27"]].map(([val, tip, bg, fc, ac]) => (
                                                                <button
                                                                    key={val}
                                                                    title={tip}
                                                                    onClick={() => { updateOp(item.id, "status", op.status === val ? "" : val); markSaved(item.id); }}
                                                                    style={{ flex: 1, padding: "2px 0", border: `1px solid ${op.status === val ? ac : "var(--color-border-tertiary)"}`, borderRadius: "3px", background: op.status === val ? bg : "transparent", color: op.status === val ? fc : "var(--color-text-tertiary)", cursor: "pointer", fontSize: "10px", fontWeight: op.status === val ? 500 : 400 }}
                                                                >
                                                                    {val === "NA" ? "N/A" : val}
                                                                </button>
                                                            ))}
                                                        </div>
                                                        {/* 완성도 점 3개 (③④⑤ 입력 여부) */}
                                                        <div style={{ display: "flex", justifyContent: "center", gap: "3px" }}>
                                                            {dots.map((filled, di) => (
                                                                <div key={di} style={{ width: "6px", height: "6px", borderRadius: "50%", background: filled ? "#639922" : "var(--color-border-tertiary)" }} />
                                                            ))}
                                                        </div>
                                                        {/* 펼치기/접기 아이콘 */}
                                                        {isExp ? <ChevronUp size={12} style={{ color: "var(--color-text-secondary)" }} /> : <ChevronDown size={12} style={{ color: "var(--color-text-tertiary)" }} />}
                                                    </div>

                                                    {/* ── 항목 상세 입력 패널 (펼쳐진 상태) ── */}
                                                    {isExp && (
                                                        <div style={{ padding: "0 14px 14px 14px", background: "var(--color-background-tertiary)" }}>
                                                            {/* 상세내용 표시 (읽기 전용 참고 정보) */}
                                                            <div style={{ fontSize: "11px", color: "var(--color-text-secondary)", lineHeight: "1.7", padding: "8px 10px", background: "var(--color-background-secondary)", borderRadius: "var(--border-radius-md)", marginBottom: "10px", borderLeft: "2px solid var(--color-border-info)" }}>
                                                                {item.detail}
                                                            </div>

                                                            {/* ② 인증구분 (고정값 표시) */}
                                                            <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "8px" }}>
                                                                <span style={{ fontSize: "10px", color: "var(--color-text-secondary)", minWidth: "80px", fontWeight: 500 }}>② 인증구분</span>
                                                                <span style={{ fontSize: "11px", padding: "1px 7px", borderRadius: "3px", background: "#E6F1FB", color: "#185FA5" }}>ISMS-P 또는 ISMS</span>
                                                            </div>

                                                            {/* ③ 운영현황 — 핵심 입력 필드 */}
                                                            <OpField
                                                                label="③ 운영현황 (또는 미선택사유)"
                                                                placeholder="인증기준에 따라 실제 운영하고 있는 내용을 육하원칙으로 상세히 기재하세요."
                                                                value={op.opDetail || ""}
                                                                onChange={(v) => { updateOp(item.id, "opDetail", v); markSaved(item.id); }}
                                                                multiline
                                                                required
                                                                missing={!op.opDetail}
                                                            />
                                                            {/* ④ 관련문서 */}
                                                            <OpField
                                                                label="④ 관련문서 (정책, 지침 등)"
                                                                placeholder="ex) 정보보호 정책서 3.2절, 접근통제 지침 v1.2"
                                                                value={op.relDoc || ""}
                                                                onChange={(v) => { updateOp(item.id, "relDoc", v); markSaved(item.id); }}
                                                            />
                                                            {/* ⑤ 기록 (증적자료) */}
                                                            <OpField
                                                                label="⑤ 기록 (증적자료)"
                                                                placeholder="ex) 운영위원회 회의록 2026-Q1, 교육이수 목록 2026"
                                                                value={op.evidence || ""}
                                                                onChange={(v) => { updateOp(item.id, "evidence", v); markSaved(item.id); }}
                                                            />
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                );
                            })}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

// ─────────────────────────────────────────────
// 18. 운영명세서 입력 필드 컴포넌트
//     — 라벨 + 텍스트 입력 (단행 / 여러 줄)
//     — required=true이면 미입력 시 경고 테두리 표시
// ─────────────────────────────────────────────
function OpField({ label, placeholder, value, onChange, multiline = false, required = false, missing = false }) {
    return (
        <div style={{ marginBottom: "8px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "4px", marginBottom: "3px" }}>
                <label style={{ fontSize: "10px", color: "var(--color-text-secondary)", fontWeight: 500 }}>{label}</label>
                {/* 필수 입력 항목 미입력 시 빨간 점 표시 */}
                {required && missing && <span style={{ width: "5px", height: "5px", borderRadius: "50%", background: "#E24B4A", display: "inline-block" }} title="입력 필요" />}
            </div>
            {multiline ? (
                <textarea
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder={placeholder}
                    rows={3}
                    style={{
                        width: "100%", boxSizing: "border-box", resize: "vertical",
                        border: `0.5px solid ${missing && required ? "#E24B4A" : "var(--color-border-secondary)"}`,
                        borderRadius: "var(--border-radius-md)", padding: "6px 8px",
                        fontSize: "12px", fontFamily: "var(--font-sans)", lineHeight: "1.6",
                        background: "var(--color-background-primary)", color: "var(--color-text-primary)",
                    }}
                />
            ) : (
                <input
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder={placeholder}
                    style={{ width: "100%", boxSizing: "border-box", fontSize: "12px" }}
                />
            )}
        </div>
    );
}

// ─────────────────────────────────────────────
// 19. 보고서 페이지 — 4탭 구조
// ─────────────────────────────────────────────
function ReportPage() {
    const [tab, setTab] = useState("summary");
    const TABS = [
        { id: "summary", label: "총평", Icon: Shield },
        { id: "detail", label: "상세 분석", Icon: List },
        { id: "matrix", label: "매트릭스·차트", Icon: BarChart2 },
        { id: "isms", label: "ISMS-P 매핑", Icon: MapIcon },
    ];
    return (
        <div>
            <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "14px 18px", marginBottom: "14px", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                    <div style={{ fontSize: "10px", color: "var(--color-text-tertiary)", marginBottom: "3px" }}>CERT Security Lab · 기술적 취약점 분석 보고서</div>
                    <h2 style={{ margin: "0 0 3px", fontWeight: 500, fontSize: "17px" }}>prod-web-01 취약점 진단 결과</h2>
                    <div style={{ fontSize: "11px", color: "var(--color-text-secondary)" }}>진단일: 2026-05-15 · CentOS 7.9 · 192.168.1.100 · KISA 가이드 v5.0</div>
                </div>
                <button style={{ display: "flex", alignItems: "center", gap: "4px", padding: "5px 10px", border: "0.5px solid var(--color-border-secondary)", borderRadius: "var(--border-radius-md)", background: "transparent", cursor: "pointer", fontSize: "11px" }}><Download size={12} /> PDF</button>
            </div>
            <div style={{ display: "flex", gap: "2px", background: "var(--color-background-secondary)", padding: "4px", borderRadius: "var(--border-radius-lg)", width: "fit-content", marginBottom: "14px" }}>
                {TABS.map(({ id, label, Icon }) => (
                    <button key={id} onClick={() => setTab(id)} style={{ display: "flex", alignItems: "center", gap: "4px", padding: "6px 11px", border: "none", borderRadius: "var(--border-radius-md)", background: tab === id ? "var(--color-background-primary)" : "transparent", color: tab === id ? "var(--color-text-primary)" : "var(--color-text-secondary)", cursor: "pointer", fontSize: "12px", fontWeight: tab === id ? 500 : 400 }}>
                        <Icon size={12} /> {label}
                    </button>
                ))}
            </div>
            {tab === "summary" && <TabSummary />}
            {tab === "detail" && <TabDetail />}
            {tab === "matrix" && <TabMatrix />}
            {tab === "isms" && <TabISMS />}
        </div>
    );
}

function TabSummary() {
    const r = 36, c = 2 * Math.PI * r, filled = c * 0.58;
    return (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "18px", display: "flex", gap: "16px", alignItems: "center" }}>
                <svg width="86" height="86" viewBox="0 0 86 86" style={{ flexShrink: 0 }}>
                    <circle cx="43" cy="43" r={r} fill="none" stroke="#FCEBEB" strokeWidth="8" />
                    <circle cx="43" cy="43" r={r} fill="none" stroke="#E24B4A" strokeWidth="8" strokeDasharray={`${filled} ${c - filled}`} strokeDashoffset={c * 0.25} strokeLinecap="round" transform="rotate(-90 43 43)" />
                    <text x="43" y="46" textAnchor="middle" style={{ fontSize: "19px", fontWeight: 500, fill: "#E24B4A" }}>58</text>
                    <text x="43" y="57" textAnchor="middle" style={{ fontSize: "9px", fill: "#888" }}>/ 100</text>
                </svg>
                <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 500, fontSize: "15px", marginBottom: "4px" }}>보안 등급: <span style={{ color: "#E24B4A" }}>위험 (D)</span></div>
                    <div style={{ fontSize: "11px", color: "var(--color-text-secondary)", lineHeight: "1.6", marginBottom: "10px" }}>20개 항목 중 16개 취약점 발견. 치명 3건 즉각 조치 필요.</div>
                    <div style={{ display: "flex", gap: "6px" }}>
                        {[["치명", 3, "#FCEBEB", "#A32D2D"], ["높음", 5, "#FAEEDA", "#854F0B"], ["보통", 8, "#E6F1FB", "#185FA5"], ["낮음", 4, "#EAF3DE", "#3B6D11"]].map(([l, v, bg, c]) => (
                            <div key={l} style={{ padding: "4px 10px", borderRadius: "var(--border-radius-md)", background: bg, textAlign: "center" }}>
                                <div style={{ fontWeight: 500, color: c, fontSize: "14px" }}>{v}</div>
                                <div style={{ fontSize: "9px", color: c }}>{l}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
            <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "14px 16px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px", fontWeight: 500, marginBottom: "10px", fontSize: "13px" }}><Shield size={13} style={{ color: "var(--color-text-info)" }} /> AI 종합 분석 총평</div>
                <div style={{ fontSize: "12px", color: "var(--color-text-secondary)", lineHeight: "1.8" }}>본 시스템은 계정 관리 및 네트워크 접근 통제 영역에서 치명적 수준의 취약점이 다수 확인되었습니다. 특히 SSH root 로그인 허용 및 패스워드 복잡성 미설정은 외부 공격자의 시스템 장악으로 이어질 수 있어 최우선 조치가 필요합니다. 불필요 서비스(telnet·ftp) 활성화로 인한 인증 정보 평문 전송 위험도 확인되었으며, 감사 로그 체계가 미흡하여 침해사고 발생 시 사후 추적이 어려운 상태입니다.</div>
            </div>
            <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "14px 16px" }}>
                <div style={{ fontWeight: 500, marginBottom: "10px", fontSize: "13px" }}>즉시 조치 필요 — 치명 항목</div>
                {VULNS.filter((v) => v.severity === "CRITICAL").map((v) => (
                    <div key={v.id} style={{ display: "flex", gap: "10px", padding: "8px 0", borderTop: "0.5px solid var(--color-border-tertiary)", alignItems: "flex-start" }}>
                        <AlertCircle size={13} style={{ color: "#E24B4A", flexShrink: 0, marginTop: "2px" }} />
                        <div>
                            <div style={{ fontSize: "12px", fontWeight: 500 }}>{v.item}</div>
                            <div style={{ fontSize: "10px", color: "var(--color-text-tertiary)", marginTop: "2px", fontFamily: "var(--font-mono)" }}>{v.id} · ISMS-P {v.isms} · {v.fix}</div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
function TabDetail() {
    const [filter, setFilter] = useState("ALL");
    const filtered = filter === "ALL" ? VULNS : VULNS.filter((v) => v.severity === filter);
    return (
        <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "14px 16px" }}>
            <div style={{ display: "flex", gap: "5px", marginBottom: "12px", flexWrap: "wrap" }}>
                {["ALL", "CRITICAL", "HIGH", "MEDIUM", "LOW"].map((s) => (
                    <button key={s} onClick={() => setFilter(s)} style={{ padding: "3px 10px", border: `0.5px solid ${filter === s ? "var(--color-border-info)" : "var(--color-border-tertiary)"}`, borderRadius: "20px", background: filter === s ? "var(--color-background-info)" : "transparent", color: filter === s ? "var(--color-text-info)" : "var(--color-text-secondary)", cursor: "pointer", fontSize: "11px", fontWeight: filter === s ? 500 : 400 }}>
                        {s === "ALL" ? `전체 (${VULNS.length})` : `${SEV[s]?.label} (${VULNS.filter((v) => v.severity === s).length})`}
                    </button>
                ))}
            </div>
            {filtered.map((v) => {
                const s = SEV[v.severity];
                return (
                    <div key={v.id} style={{ display: "flex", gap: "10px", padding: "9px 0", borderTop: "0.5px solid var(--color-border-tertiary)", alignItems: "flex-start" }}>
                        <span style={{ flexShrink: 0, padding: "2px 6px", borderRadius: "3px", background: s.light, color: s.color, fontSize: "9px", fontWeight: 500, minWidth: "28px", textAlign: "center", marginTop: "2px" }}>{s.label}</span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: "12px", fontWeight: 500, marginBottom: "2px" }}>{v.item}</div>
                            <div style={{ display: "flex", gap: "6px", fontSize: "10px", color: "var(--color-text-secondary)", flexWrap: "wrap" }}>
                                <span style={{ fontFamily: "var(--font-mono)" }}>{v.id}</span><span>·</span><span>{v.category}</span><span>·</span><span>ISMS-P {v.isms}</span>
                                <span style={{ padding: "0 5px", borderRadius: "3px", background: v.status === "조치완료" ? "#EAF3DE" : "#FCEBEB", color: v.status === "조치완료" ? "#3B6D11" : "#A32D2D" }}>{v.status}</span>
                            </div>
                            <div style={{ fontSize: "10px", color: "var(--color-text-tertiary)", fontFamily: "var(--font-mono)", marginTop: "2px" }}>→ {v.fix}</div>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
function TabMatrix() {
    return (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "14px 16px" }}>
                <div style={{ fontWeight: 500, marginBottom: "8px", fontSize: "13px" }}>카테고리별 취약점 분포</div>
                <div style={{ display: "flex", gap: "10px", marginBottom: "8px", flexWrap: "wrap" }}>
                    {[["치명", "#E24B4A"], ["높음", "#EF9F27"], ["보통", "#378ADD"], ["낮음", "#639922"]].map(([l, c]) => (
                        <span key={l} style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "11px", color: "var(--color-text-secondary)" }}>
                            <span style={{ width: "9px", height: "9px", borderRadius: "2px", background: c, display: "inline-block" }} />{l}
                        </span>
                    ))}
                </div>
                <div style={{ width: "100%", height: "180px" }}>
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={CAT_DATA} margin={{ top: 4, right: 8, left: -24, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
                            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                            <YAxis tick={{ fontSize: 11 }} />
                            <Tooltip contentStyle={{ fontSize: "12px" }} />
                            <Bar dataKey="CRITICAL" stackId="a" fill="#E24B4A" name="치명" />
                            <Bar dataKey="HIGH" stackId="a" fill="#EF9F27" name="높음" />
                            <Bar dataKey="MEDIUM" stackId="a" fill="#378ADD" name="보통" />
                            <Bar dataKey="LOW" stackId="a" fill="#639922" name="낮음" radius={[2, 2, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>
            <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "14px 16px", display: "flex", gap: "16px", alignItems: "center" }}>
                <div style={{ width: "140px", height: "140px", flexShrink: 0 }}>
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie data={SEV_DATA} cx="50%" cy="50%" innerRadius={38} outerRadius={62} dataKey="value" paddingAngle={2}>
                                {SEV_DATA.map((e, i) => <Cell key={i} fill={e.color} />)}
                            </Pie>
                            <Tooltip contentStyle={{ fontSize: "11px" }} formatter={(v, n) => [`${v}건`, n]} />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
                <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 500, marginBottom: "10px", fontSize: "13px" }}>심각도별 분포 (총 20건)</div>
                    {SEV_DATA.map((d) => (
                        <div key={d.name} style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                            <span style={{ width: "10px", height: "10px", borderRadius: "50%", background: d.color, flexShrink: 0 }} />
                            <span style={{ fontSize: "11px", minWidth: "32px" }}>{d.name}</span>
                            <div style={{ flex: 1, height: "5px", background: "var(--color-background-secondary)", borderRadius: "3px", overflow: "hidden" }}>
                                <div style={{ height: "100%", width: `${(d.value / 20) * 100}%`, background: d.color, borderRadius: "3px" }} />
                            </div>
                            <span style={{ fontSize: "11px", color: "var(--color-text-secondary)", minWidth: "26px" }}>{d.value}건</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
function TabISMS() {
    return (
        <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "14px 16px" }}>
            <div style={{ fontWeight: 500, marginBottom: "4px", fontSize: "13px" }}>ISMS-P 통제항목 준수 현황</div>
            <div style={{ fontSize: "11px", color: "var(--color-text-secondary)", marginBottom: "14px" }}>진단 결과 자동 매핑 · 8개 통제항목</div>
            {ISMS_SUMMARY.map((r) => {
                const rate = Math.round((r.pass / r.total) * 100);
                const barColor = rate === 100 ? "#639922" : rate >= 50 ? "#EF9F27" : "#E24B4A";
                return (
                    <div key={r.control} style={{ display: "flex", alignItems: "center", gap: "10px", padding: "8px 0", borderTop: "0.5px solid var(--color-border-tertiary)" }}>
                        <div style={{ minWidth: "42px", fontFamily: "var(--font-mono)", fontSize: "11px", fontWeight: 500, color: "var(--color-text-info)" }}>{r.control}</div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: "12px", marginBottom: "4px" }}>{r.title}</div>
                            <div style={{ height: "4px", background: "var(--color-background-secondary)", borderRadius: "2px", overflow: "hidden" }}>
                                <div style={{ height: "100%", width: `${rate}%`, background: barColor, borderRadius: "2px" }} />
                            </div>
                        </div>
                        <div style={{ minWidth: "64px", textAlign: "right", fontSize: "12px" }}>
                            <span style={{ color: barColor, fontWeight: 500 }}>{rate}%</span>
                            <span style={{ color: "var(--color-text-tertiary)", marginLeft: "4px" }}>{r.pass}/{r.total}</span>
                        </div>
                    </div>
                );
            })}
            <div style={{ marginTop: "12px", padding: "10px 12px", background: "var(--color-background-secondary)", borderRadius: "var(--border-radius-md)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontWeight: 500, fontSize: "13px" }}>전체 ISMS-P 준수율</span>
                <div>
                    <span style={{ fontWeight: 500, fontSize: "18px", color: "#EF9F27" }}>62%</span>
                    <span style={{ fontSize: "11px", color: "var(--color-text-tertiary)", marginLeft: "6px" }}>9/26 통과</span>
                </div>
            </div>
        </div>
    );
}

// ─────────────────────────────────────────────
// 20. Gap 분석 페이지
// ─────────────────────────────────────────────
function GapAnalysisPage() {
    const [tab, setTab] = useState("summary");

    return (
        <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                <h2 style={{ margin: 0, fontWeight: 500, fontSize: "20px" }}>Gap 분석</h2>
                <div style={{ display: "flex", gap: "8px" }}>
                    <button style={{ display: "flex", alignItems: "center", gap: "6px", padding: "6px 12px", border: "0.5px solid var(--color-border-secondary)", borderRadius: "var(--border-radius-md)", background: "transparent", color: "var(--color-text-secondary)", cursor: "pointer", fontSize: "12px" }}>
                        <FileDown size={13} style={{ color: "#E24B4A" }} /> PDF 다운로드
                    </button>
                    <button style={{ display: "flex", alignItems: "center", gap: "6px", padding: "6px 12px", border: "0.5px solid var(--color-border-secondary)", borderRadius: "var(--border-radius-md)", background: "transparent", color: "var(--color-text-secondary)", cursor: "pointer", fontSize: "12px" }}>
                        <FileDown size={13} style={{ color: "#639922" }} /> 엑셀 다운로드
                    </button>
                    <button style={{ display: "flex", alignItems: "center", gap: "6px", padding: "6px 12px", border: "0.5px solid var(--color-border-secondary)", borderRadius: "var(--border-radius-md)", background: "transparent", color: "var(--color-text-secondary)", cursor: "pointer", fontSize: "12px" }}>
                        <Filter size={13} /> 필터
                    </button>
                </div>
            </div>

            <div style={{ display: "flex", gap: "2px", borderBottom: "1px solid var(--color-border-tertiary)", marginBottom: "16px" }}>
                {[
                    { id: "summary", label: "분석 요약" },
                    { id: "detail", label: "분석 결과" }
                ].map(({ id, label }) => (
                    <button key={id} onClick={() => setTab(id)} style={{ padding: "8px 16px", border: "none", borderBottom: `2px solid ${tab === id ? "var(--color-border-info)" : "transparent"}`, background: "transparent", color: tab === id ? "var(--color-text-info)" : "var(--color-text-secondary)", cursor: "pointer", fontSize: "14px", fontWeight: tab === id ? 500 : 400, marginBottom: "-1px" }}>
                        {label}
                    </button>
                ))}
            </div>

            {tab === "summary" && <GapSummaryTab />}
            {tab === "detail" && <GapResultTab />}
        </div>
    );
}

function GapSummaryTab() {
    return (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "10px" }}>
                <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "16px", display: "flex", alignItems: "center", gap: "12px" }}>
                    <div style={{ width: "36px", height: "36px", borderRadius: "50%", background: "#E6F1FB", display: "flex", alignItems: "center", justifyContent: "center" }}><List size={18} style={{ color: "#378ADD" }} /></div>
                    <div>
                        <div style={{ fontSize: "11px", color: "var(--color-text-secondary)", marginBottom: "4px" }}>전체 통제항목</div>
                        <div style={{ fontSize: "22px", fontWeight: 500 }}>263</div>
                        <div style={{ fontSize: "10px", color: "var(--color-text-tertiary)" }}>전체 항목 수</div>
                    </div>
                </div>
                <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "16px", display: "flex", alignItems: "center", gap: "12px" }}>
                    <div style={{ width: "36px", height: "36px", borderRadius: "50%", background: "#EAF3DE", display: "flex", alignItems: "center", justifyContent: "center" }}><CheckCircle size={18} style={{ color: "#639922" }} /></div>
                    <div>
                        <div style={{ fontSize: "11px", color: "var(--color-text-secondary)", marginBottom: "4px" }}>충족 (Y)</div>
                        <div style={{ fontSize: "22px", fontWeight: 500 }}>260</div>
                        <div style={{ fontSize: "10px", color: "var(--color-text-tertiary)" }}>98.86%</div>
                    </div>
                </div>
                <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "16px", display: "flex", alignItems: "center", gap: "12px" }}>
                    <div style={{ width: "36px", height: "36px", borderRadius: "50%", background: "#FAEEDA", display: "flex", alignItems: "center", justifyContent: "center" }}><AlertCircle size={18} style={{ color: "#EF9F27" }} /></div>
                    <div>
                        <div style={{ fontSize: "11px", color: "var(--color-text-secondary)", marginBottom: "4px" }}>부분충족 (P)</div>
                        <div style={{ fontSize: "22px", fontWeight: 500 }}>3</div>
                        <div style={{ fontSize: "10px", color: "var(--color-text-tertiary)" }}>1.14%</div>
                    </div>
                </div>
                <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "16px", display: "flex", alignItems: "center", gap: "12px" }}>
                    <div style={{ width: "36px", height: "36px", borderRadius: "50%", background: "#F4F0FF", display: "flex", alignItems: "center", justifyContent: "center" }}><Shield size={18} style={{ color: "#8B5CF6" }} /></div>
                    <div>
                        <div style={{ fontSize: "11px", color: "var(--color-text-secondary)", marginBottom: "4px" }}>전체 점수</div>
                        <div style={{ fontSize: "22px", fontWeight: 500 }}>99 <span style={{ fontSize: "14px", fontWeight: 400 }}>점</span></div>
                        <div style={{ fontSize: "10px", color: "var(--color-text-tertiary)" }}>전체 평균 점수</div>
                    </div>
                </div>
            </div>

            <div style={{ display: "flex", gap: "16px" }}>
                <div style={{ flex: 1, background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "16px" }}>
                    <div style={{ fontWeight: 500, fontSize: "14px", marginBottom: "16px" }}>영역별 Gap 분석 요약</div>
                    <div style={{ display: "grid", gridTemplateColumns: "70px 180px 40px 30px 30px 30px 30px 40px", gap: "8px", borderBottom: "1px solid var(--color-border-tertiary)", paddingBottom: "8px", marginBottom: "8px", fontSize: "11px", color: "var(--color-text-secondary)", fontWeight: 500, textAlign: "center" }}>
                        <div style={{ textAlign: "left" }}>분야</div>
                        <div style={{ textAlign: "left" }}>영역</div>
                        <div>항목수</div>
                        <div style={{ color: "#639922" }}>Y</div>
                        <div style={{ color: "#EF9F27" }}>P</div>
                        <div style={{ color: "#E24B4A" }}>N</div>
                        <div>NA</div>
                        <div>점수</div>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "11px" }}>
                        {GAP_SUMMARY_DATA.map((row, idx) => (
                            <div key={idx} style={{ display: "grid", gridTemplateColumns: "70px 180px 40px 30px 30px 30px 30px 40px", gap: "8px", alignItems: "center", textAlign: "center" }}>
                                <div style={{ textAlign: "left", color: "var(--color-text-secondary)" }}>{row.cat}</div>
                                <div style={{ textAlign: "left", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }} title={row.domain}>{row.domain}</div>
                                <div>{row.total}</div>
                                <div style={{ color: row.y > 0 ? "#639922" : "inherit" }}>{row.y}</div>
                                <div style={{ color: row.p > 0 ? "#EF9F27" : "inherit" }}>{row.p}</div>
                                <div style={{ color: row.n > 0 ? "#E24B4A" : "inherit" }}>{row.n}</div>
                                <div>{row.na}</div>
                                <div style={{ fontWeight: 500, color: row.score < 90 ? "#EF9F27" : "inherit" }}>{row.score}</div>
                            </div>
                        ))}
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "70px 180px 40px 30px 30px 30px 30px 40px", gap: "8px", marginTop: "12px", paddingTop: "12px", borderTop: "1px solid var(--color-border-tertiary)", fontSize: "12px", fontWeight: 500, textAlign: "center", background: "var(--color-background-secondary)", padding: "12px 0", borderRadius: "0 0 8px 8px", margin: "12px -16px -16px" }}>
                        <div style={{ gridColumn: "1 / span 2" }}>전체</div>
                        <div>263</div>
                        <div style={{ color: "#639922" }}>260</div>
                        <div style={{ color: "#EF9F27" }}>3</div>
                        <div style={{ color: "#E24B4A" }}>0</div>
                        <div>0</div>
                        <div>99</div>
                    </div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "16px", width: "450px" }}>
                    <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "16px", height: "240px", display: "flex", flexDirection: "column" }}>
                        <div style={{ fontWeight: 500, fontSize: "14px", marginBottom: "12px" }}>영역별 점수 (막대 차트)</div>
                        <div style={{ flex: 1, width: "100%" }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={GAP_SUMMARY_DATA} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.05)" />
                                    <XAxis tickFormatter={(val, i) => i + 1} tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                                    <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                                    <Tooltip contentStyle={{ fontSize: "11px" }} labelFormatter={(l, items) => items[0]?.payload?.domain} />
                                    <Bar dataKey="score" radius={[2, 2, 0, 0]}>
                                        {GAP_SUMMARY_DATA.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.score < 90 ? "#FDE047" : "#86EFAC"} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                    <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "16px", height: "300px", display: "flex", flexDirection: "column" }}>
                        <div style={{ fontWeight: 500, fontSize: "14px", marginBottom: "12px" }}>영역별 점수 (레이더 차트)</div>
                        <div style={{ flex: 1, width: "100%", position: "relative" }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <RadarChart data={GAP_SUMMARY_DATA} outerRadius="70%">
                                    <PolarGrid stroke="rgba(0,0,0,0.1)" />
                                    <PolarAngleAxis dataKey="domain" tickFormatter={(v) => v.split(". ")[0]} tick={{ fontSize: 9, fill: "var(--color-text-secondary)" }} />
                                    <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fontSize: 9 }} />
                                    <Radar name="점수" dataKey="score" stroke="#10B981" fill="#10B981" fillOpacity={0.1} />
                                    <Tooltip />
                                </RadarChart>
                            </ResponsiveContainer>
                            <div style={{ position: "absolute", bottom: 10, right: 10, fontSize: "10px", display: "flex", flexDirection: "column", gap: "4px" }}>
                                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}><div style={{ width: "12px", height: "8px", background: "#86EFAC", borderRadius: "2px" }} /> 90~100</div>
                                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}><div style={{ width: "12px", height: "8px", background: "#FDE047", borderRadius: "2px" }} /> 70~89</div>
                                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}><div style={{ width: "12px", height: "8px", background: "#FCA5A5", borderRadius: "2px" }} /> 0~69</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "16px" }}>
                <div style={{ fontWeight: 500, fontSize: "14px", marginBottom: "16px" }}>최근 평가 상태 (부분충족 항목)</div>
                <div style={{ display: "grid", gridTemplateColumns: "120px 140px 80px 1fr 1fr 100px 80px", gap: "8px", borderBottom: "1px solid var(--color-border-tertiary)", paddingBottom: "8px", marginBottom: "8px", fontSize: "11px", color: "var(--color-text-secondary)", fontWeight: 500, textAlign: "center" }}>
                    <div>통제영역</div>
                    <div>통제항목</div>
                    <div>항목별 평가</div>
                    <div>현황 및 문제점</div>
                    <div>개선 방안</div>
                    <div>인터뷰 대상</div>
                    <div>관련 증적</div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "11px" }}>
                    {GAP_RECENT_ISSUES.map((row, idx) => (
                        <div key={idx} style={{ display: "grid", gridTemplateColumns: "120px 140px 80px 1fr 1fr 100px 80px", gap: "8px", alignItems: "center", textAlign: "center", borderBottom: idx < GAP_RECENT_ISSUES.length - 1 ? "0.5px solid var(--color-border-tertiary)" : "none", paddingBottom: idx < GAP_RECENT_ISSUES.length - 1 ? "10px" : 0 }}>
                            <div style={{ color: "var(--color-text-secondary)" }}>{row.domain}</div>
                            <div style={{ fontWeight: 500 }}>{row.control}</div>
                            <div>
                                <span style={{ padding: "3px 8px", background: "#FAEEDA", color: "#854F0B", borderRadius: "4px", fontWeight: 500 }}>{row.status}</span>
                            </div>
                            <div style={{ textAlign: "left", lineHeight: "1.4" }}>{row.issue}</div>
                            <div style={{ textAlign: "left", lineHeight: "1.4" }}>{row.remediation}</div>
                            <div>{row.interviewee}</div>
                            <div style={{ display: "flex", justifyContent: "center", gap: "6px", color: "var(--color-text-info)" }}>
                                <Copy size={13} style={{ cursor: "pointer" }} />
                                <FileText size={13} style={{ cursor: "pointer" }} />
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

function GapResultTab() {
    const [expanded, setExpanded] = useState({});
    const toggle = (idx) => setExpanded(prev => ({ ...prev, [idx]: !prev[idx] }));

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {GAP_DETAIL_DATA.map((group, idx) => (
                <div key={idx} style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", overflow: "hidden" }}>
                    <button onClick={() => toggle(idx)} style={{ width: "100%", display: "flex", alignItems: "center", padding: "14px 16px", background: expanded[idx] ? "var(--color-background-secondary)" : "transparent", border: "none", cursor: "pointer", textAlign: "left" }}>
                        <span style={{ fontWeight: 500, fontSize: "14px", flex: 1 }}>{group.cat}</span>
                        <div style={{ display: "flex", alignItems: "center", gap: "12px", fontSize: "12px", color: "var(--color-text-secondary)", marginRight: "16px" }}>
                            <span>{group.count}개 항목</span>
                            <span>|</span>
                            <span>{group.y}Y {group.p}P {group.n}N {group.na}NA</span>
                            <span>|</span>
                            <span style={{ fontWeight: 500, color: "var(--color-text-primary)" }}>{group.score}점</span>
                        </div>
                        {expanded[idx] ? <ChevronUp size={16} style={{ color: "var(--color-text-tertiary)" }} /> : <ChevronDown size={16} style={{ color: "var(--color-text-tertiary)" }} />}
                    </button>
                    {expanded[idx] && (
                        <div style={{ padding: "0 16px 16px", borderTop: "1px solid var(--color-border-tertiary)" }}>
                            <div style={{ display: "grid", gridTemplateColumns: "50px 140px 60px 1fr 1fr 80px 80px", gap: "10px", padding: "12px 0 8px", borderBottom: "1px solid var(--color-border-tertiary)", fontSize: "11px", color: "var(--color-text-secondary)", fontWeight: 500, textAlign: "center" }}>
                                <div>코드</div>
                                <div>통제항목</div>
                                <div>평가</div>
                                <div>현황 및 문제점</div>
                                <div>개선 방안</div>
                                <div>인터뷰 대상</div>
                                <div>증적</div>
                            </div>
                            <div style={{ display: "flex", flexDirection: "column" }}>
                                {group.items.length > 0 ? group.items.map((item, i) => (
                                    <div key={i} style={{ display: "grid", gridTemplateColumns: "50px 140px 60px 1fr 1fr 80px 80px", gap: "10px", alignItems: "center", padding: "10px 0", borderBottom: i < group.items.length - 1 ? "1px solid var(--color-border-tertiary)" : "none", fontSize: "11px", textAlign: "center" }}>
                                        <div style={{ fontFamily: "var(--font-mono)", color: "var(--color-text-info)" }}>{item.code}</div>
                                        <div style={{ fontWeight: 500 }}>{item.title}</div>
                                        <div>
                                            <span style={{ padding: "2px 6px", background: item.eval === "P" ? "#FAEEDA" : item.eval === "Y" ? "#EAF3DE" : "#FCEBEB", color: item.eval === "P" ? "#854F0B" : item.eval === "Y" ? "#3B6D11" : "#A32D2D", borderRadius: "3px", fontWeight: 500 }}>{item.eval}</span>
                                        </div>
                                        <div style={{ textAlign: "left", lineHeight: "1.4" }}>{item.issue}</div>
                                        <div style={{ textAlign: "left", lineHeight: "1.4" }}>
                                            <input type="text" defaultValue={item.remediation} style={{ width: "100%", padding: "4px 6px", border: "1px solid var(--color-border-secondary)", borderRadius: "3px", fontSize: "11px", background: "var(--color-background-secondary)" }} />
                                        </div>
                                        <div>{item.interviewee}</div>
                                        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: "4px" }}>
                                            <FileText size={12} style={{ color: "var(--color-text-info)" }} />
                                            <span style={{ fontSize: "10px", color: "var(--color-text-secondary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "50px" }} title={item.evidence}>{item.evidence}</span>
                                        </div>
                                    </div>
                                )) : (
                                    <div style={{ padding: "24px", textAlign: "center", color: "var(--color-text-tertiary)", fontSize: "12px" }}>항목이 없습니다 (목업 데이터 생략).</div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            ))}
            <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", overflow: "hidden" }}>
                <div style={{ width: "100%", display: "flex", alignItems: "center", padding: "14px 16px", background: "transparent", border: "none" }}>
                    <span style={{ fontWeight: 500, fontSize: "14px", flex: 1 }}>전체</span>
                    <div style={{ display: "flex", alignItems: "center", gap: "12px", fontSize: "12px", color: "var(--color-text-secondary)", marginRight: "16px" }}>
                        <span>263개 항목</span>
                        <span>|</span>
                        <span>260Y 3P 0N 0NA</span>
                        <span>|</span>
                        <span style={{ fontWeight: 500, color: "var(--color-text-primary)" }}>99점</span>
                    </div>
                    <ChevronDown size={16} style={{ color: "var(--color-text-tertiary)" }} />
                </div>
            </div>
        </div>
    );
}