'use client';

// ============================================================
//  CERT Security Lab — SecuAudit 2.0 개선 UX 프로토타입
//  개선 포인트:
//   ① 대시보드: KPI 명확화 + 자산별 진단 현황 한눈에
//   ② 자산 관리: 자산 유형(Linux/Windows/Network)별 스크립트 다운로드
//   ③ 서버 진단: 5단계 위저드 (자산선택→스크립트→업로드→분석→완료)
//   ④ 보고서: 총평/상세분석/매트릭스·차트/ISMS-P 매핑 4탭 구조
// ============================================================

import { useState, useEffect } from "react";

// lucide-react 아이콘 임포트 (Map은 JS 내장 Map과 충돌 방지를 위해 별칭)
import {
  LayoutDashboard, Server, Activity, FileText, Download, Upload,
  CheckCircle, AlertCircle, AlertTriangle, Info, ChevronRight,
  Shield, Plus, Terminal, Copy, BarChart2, List, Map as MapIcon,
  RefreshCw, XCircle
} from "lucide-react";

// recharts 차트 컴포넌트 임포트 (BarChart는 recharts 것)
import {
  BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from "recharts";

// ─────────────────────────────────────────────
// 1. 공통 상수 — 심각도 레이블·색상·아이콘 매핑
// ─────────────────────────────────────────────
const SEV = {
  CRITICAL: { label: "치명",  color: "#E24B4A", light: "#FCEBEB", dark: "#A32D2D", Icon: AlertCircle   },
  HIGH:     { label: "높음",  color: "#EF9F27", light: "#FAEEDA", dark: "#854F0B", Icon: AlertTriangle },
  MEDIUM:   { label: "보통",  color: "#378ADD", light: "#E6F1FB", dark: "#185FA5", Icon: Info           },
  LOW:      { label: "낮음",  color: "#639922", light: "#EAF3DE", dark: "#3B6D11", Icon: Info           },
};

// ─────────────────────────────────────────────
// 2. 자산 유형별 스크립트 메타 정보
//    — 각 자산 유형마다 별도 스크립트를 제공해야 하므로 분리 정의
// ─────────────────────────────────────────────
const SCRIPTS: Record<string, { file: string; scp: (ip: string) => string; cmd: string; items: number; output: string; lang: string }> = {
  linux: {
    file:    "certlab_linux_audit_v2.3.sh",
    scp:     (ip: string) => `scp certlab_linux_audit_v2.3.sh user@${ip}:/tmp/`,
    cmd:     "cd /tmp && sudo bash certlab_linux_audit_v2.3.sh",
    items:   647,
    output:  "certlab_audit_result.json",
    lang:    "bash",
  },
  windows: {
    file:    "certlab_windows_audit_v2.1.ps1",
    scp:     (ip: string) => `Copy-Item certlab_windows_audit_v2.1.ps1 \\\\${ip}\\C$\\temp\\`,
    cmd:     "cd C:\\temp; Set-ExecutionPolicy Bypass -Scope Process; .\\certlab_windows_audit_v2.1.ps1",
    items:   421,
    output:  "certlab_audit_result.json",
    lang:    "powershell",
  },
  network: {
    file:    "certlab_network_audit_v1.5.sh",
    scp:     (ip: string) => `scp certlab_network_audit_v1.5.sh admin@${ip}:/tmp/`,
    cmd:     "cd /tmp && bash certlab_network_audit_v1.5.sh",
    items:   203,
    output:  "certlab_audit_result.json",
    lang:    "bash",
  },
};

// ─────────────────────────────────────────────
// 3. 등록 자산 목업 데이터
// ─────────────────────────────────────────────
const ASSETS_DATA = [
  { id: 1, name: "prod-web-01",  type: "linux",   os: "CentOS 7.9",          ip: "192.168.1.100", lastScan: "2026-05-15", score: 58,   status: "done",    critical: 3, high: 5, medium: 8, low: 4 },
  { id: 2, name: "prod-db-01",   type: "linux",   os: "Ubuntu 22.04 LTS",    ip: "192.168.1.101", lastScan: "2026-05-14", score: 72,   status: "done",    critical: 1, high: 3, medium: 6, low: 7 },
  { id: 3, name: "win-ad-01",    type: "windows", os: "Windows Server 2019", ip: "192.168.1.50",  lastScan: null,         score: null, status: "pending", critical: 0, high: 0, medium: 0, low: 0 },
];

// ─────────────────────────────────────────────
// 4. 취약점 상세 목업 (prod-web-01 기준 10건)
// ─────────────────────────────────────────────
const VULNS = [
  { id: "LNX-ACCT-001", category: "계정관리", severity: "CRITICAL", item: "root 계정 비밀번호 복잡성 미흡",   isms: "2.2.1", status: "미조치",  fix: "minlen=8, ucredit=-1 설정"           },
  { id: "LNX-NET-003",  category: "네트워크", severity: "CRITICAL", item: "SSH root 로그인 허용",             isms: "2.4.2", status: "미조치",  fix: "PermitRootLogin no 설정"             },
  { id: "LNX-ACCT-004", category: "계정관리", severity: "CRITICAL", item: "패스워드 최대 사용기간 미설정",    isms: "2.2.1", status: "미조치",  fix: "PASS_MAX_DAYS 90 설정"               },
  { id: "LNX-SERV-001", category: "서비스",   severity: "HIGH",     item: "불필요 서비스 실행 (telnet·ftp)", isms: "4.1.1", status: "미조치",  fix: "systemctl disable telnet vsftpd"    },
  { id: "LNX-ACCT-003", category: "계정관리", severity: "HIGH",     item: "계정 잠금 정책 미설정",            isms: "2.1.1", status: "미조치",  fix: "pam_faillock 모듈 설정"              },
  { id: "LNX-LOG-002",  category: "로그관리", severity: "MEDIUM",   item: "감사 로그(auditd) 미설정",         isms: "2.9.1", status: "미조치",  fix: "auditd 서비스 활성화 및 규칙 설정"   },
  { id: "LNX-FILE-001", category: "파일권한", severity: "MEDIUM",   item: "/etc/shadow 권한 과다 (644)",       isms: "3.1.1", status: "조치완료", fix: "chmod 000 /etc/shadow"              },
  { id: "LNX-NET-001",  category: "네트워크", severity: "MEDIUM",   item: "방화벽 기본 차단 정책 미설정",     isms: "2.4.1", status: "미조치",  fix: "iptables -P INPUT DROP"             },
  { id: "LNX-SERV-003", category: "서비스",   severity: "LOW",      item: "HTTP 서버 버전 정보 노출",          isms: "4.1.2", status: "조치완료", fix: "ServerTokens Prod 설정"             },
  { id: "LNX-LOG-001",  category: "로그관리", severity: "LOW",      item: "로그 보존 기간 설정 미흡 (7일)",   isms: "2.9.1", status: "미조치",  fix: "logrotate 보존기간 90일로 변경"      },
];

// ─────────────────────────────────────────────
// 5. 카테고리별 취약점 분포 (누적 바 차트용)
// ─────────────────────────────────────────────
const CAT_DATA = [
  { name: "계정관리", CRITICAL: 2, HIGH: 1, MEDIUM: 0, LOW: 0 },
  { name: "네트워크", CRITICAL: 1, HIGH: 0, MEDIUM: 1, LOW: 0 },
  { name: "서비스",   CRITICAL: 0, HIGH: 1, MEDIUM: 0, LOW: 1 },
  { name: "로그관리", CRITICAL: 0, HIGH: 0, MEDIUM: 1, LOW: 1 },
  { name: "파일권한", CRITICAL: 0, HIGH: 0, MEDIUM: 1, LOW: 0 },
];

// ─────────────────────────────────────────────
// 6. 심각도별 분포 (도넛 차트용)
// ─────────────────────────────────────────────
const SEV_DATA = [
  { name: "치명",  value: 3,  color: "#E24B4A" },
  { name: "높음",  value: 5,  color: "#EF9F27" },
  { name: "보통",  value: 8,  color: "#378ADD" },
  { name: "낮음",  value: 4,  color: "#639922" },
];

// ─────────────────────────────────────────────
// 7. ISMS-P 통제항목 매핑 데이터
// ─────────────────────────────────────────────
const ISMS_DATA = [
  { control: "2.1.1", title: "정책의 유지관리",      total: 3, pass: 1 },
  { control: "2.2.1", title: "주요 직무자 지정",      total: 4, pass: 0 },
  { control: "2.4.1", title: "네트워크 접근",          total: 4, pass: 2 },
  { control: "2.4.2", title: "원격접근 통제",          total: 3, pass: 0 },
  { control: "2.9.1", title: "로그 및 접속기록 관리", total: 5, pass: 2 },
  { control: "3.1.1", title: "개인정보 수집 제한",     total: 2, pass: 2 },
  { control: "4.1.1", title: "공개서버 보안",          total: 3, pass: 1 },
  { control: "4.1.2", title: "전자거래 보안",          total: 2, pass: 1 },
];

// ─────────────────────────────────────────────
// 8. 공통 유틸 컴포넌트 — 보안 점수 색상 계산
// ─────────────────────────────────────────────
function scoreColor(score: number | null) {
  if (!score) return "#94A3B8";
  if (score < 60) return "#E24B4A";
  if (score < 75) return "#EF9F27";
  return "#639922";
}

// ─────────────────────────────────────────────
// 9. 공통 컴포넌트 — 심각도별 개수 뱃지 묶음
// ─────────────────────────────────────────────
function SevBadges({ a }) {
  return (
    <div style={{ display: "flex", gap: "4px" }}>
      {/* 치명 건수가 있을 때만 렌더링 */}
      {a.critical > 0 && (
        <span style={{ fontSize: "10px", padding: "1px 5px", borderRadius: "3px", background: "#FCEBEB", color: "#A32D2D", fontWeight: 500 }}>
          C:{a.critical}
        </span>
      )}
      {/* 높음 건수 */}
      {a.high > 0 && (
        <span style={{ fontSize: "10px", padding: "1px 5px", borderRadius: "3px", background: "#FAEEDA", color: "#854F0B", fontWeight: 500 }}>
          H:{a.high}
        </span>
      )}
      {/* 보통 건수 */}
      {a.medium > 0 && (
        <span style={{ fontSize: "10px", padding: "1px 5px", borderRadius: "3px", background: "#E6F1FB", color: "#185FA5", fontWeight: 500 }}>
          M:{a.medium}
        </span>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// 10. 메인 앱 — 페이지 상태 및 진단 위저드 상태 관리
// ─────────────────────────────────────────────
export default function App() {
  // 현재 표시할 페이지 (dashboard | assets | diagnosis | report)
  const [page, setPage] = useState("dashboard");

  // 서버 진단 위저드 단계 (0=자산선택, 1=스크립트, 2=업로드, 3=분석중, 4=완료)
  const [diagStep, setDiagStep] = useState(0);

  // 진단 대상으로 선택된 자산 객체
  const [selectedAsset, setSelectedAsset] = useState(null);

  // AI 분석 진행 중 여부 (true이면 progress 업데이트)
  const [analyzing, setAnalyzing] = useState(false);

  // 분석 진행률 (0~100)
  const [progress, setProgress] = useState(0);

  // 분석 시뮬레이션: analyzing 상태일 때 60ms마다 2%씩 진행
  useEffect(() => {
    if (!analyzing) return;
    const timer = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          // 100% 도달 시 분석 완료, 단계를 4(완료)로 이동
          clearInterval(timer);
          setAnalyzing(false);
          setDiagStep(4);
          return 100;
        }
        return p + 2; // 매 틱마다 2% 증가
      });
    }, 60);
    return () => clearInterval(timer); // 컴포넌트 언마운트 시 정리
  }, [analyzing]);

  // 자산 카드에서 "진단 시작" 클릭 → 위저드 1단계로 바로 이동
  const startDiagnosis = (asset) => {
    setSelectedAsset(asset); // 선택 자산 저장
    setDiagStep(1);           // 스크립트 다운로드 단계로 시작
    setPage("diagnosis");
    setProgress(0);
  };

  // 파일 업로드 완료 → 분석 시작 (단계 3으로 전환 + 시뮬레이션 시작)
  const handleUpload = () => {
    setDiagStep(3);
    setProgress(0);
    setAnalyzing(true);
  };

  return (
    // 전체 레이아웃: 사이드바(고정) + 메인 컨텐츠(가변)
    <div style={{ display: "flex", minHeight: "680px", fontFamily: "var(--font-sans)", fontSize: "13px" }}>
      {/* 사이드바 네비게이션 */}
      <Sidebar
        page={page}
        setPage={(p) => {
          setPage(p);
          // 진단 메뉴로 이동 시 위저드를 자산선택(0단계)으로 초기화
          if (p === "diagnosis") setDiagStep(0);
        }}
      />
      {/* 메인 컨텐츠 영역 */}
      <main
        style={{
          flex: 1,
          background: "var(--color-background-tertiary)",
          padding: "20px",
          overflow: "auto",
          minWidth: 0,
        }}
      >
        {page === "dashboard" && (
          <DashboardPage startDiagnosis={startDiagnosis} setPage={setPage} />
        )}
        {page === "assets" && (
          <AssetsPage startDiagnosis={startDiagnosis} />
        )}
        {page === "diagnosis" && (
          <DiagnosisPage
            step={diagStep}
            setStep={setDiagStep}
            asset={selectedAsset}
            setAsset={setSelectedAsset}
            onUpload={handleUpload}
            analyzing={analyzing}
            progress={progress}
            setPage={setPage}
          />
        )}
        {page === "report" && <ReportPage />}
      </main>
    </div>
  );
}

// ─────────────────────────────────────────────
// 11. 사이드바 컴포넌트
//     — 브랜드 로고 + 4개 메뉴 + 하단 플랜 정보
// ─────────────────────────────────────────────
function Sidebar({ page, setPage }) {
  // 네비게이션 항목 정의
  const NAV = [
    { id: "dashboard", Icon: LayoutDashboard, label: "대시보드" },
    { id: "assets",    Icon: Server,          label: "자산 관리" },
    { id: "diagnosis", Icon: Activity,        label: "서버 진단" },
    { id: "report",    Icon: FileText,        label: "보고서"    },
  ];
  return (
    <nav
      style={{
        width: "188px",
        flexShrink: 0,
        background: "var(--color-background-primary)",
        borderRight: "0.5px solid var(--color-border-tertiary)",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* 브랜드 영역 */}
      <div
        style={{
          padding: "14px 16px",
          borderBottom: "0.5px solid var(--color-border-tertiary)",
          display: "flex",
          alignItems: "center",
          gap: "8px",
        }}
      >
        <Shield size={18} style={{ color: "var(--color-text-info)", flexShrink: 0 }} />
        <div>
          <div style={{ fontWeight: 500, fontSize: "13px" }}>CERT Security Lab</div>
          <div style={{ fontSize: "10px", color: "var(--color-text-tertiary)" }}>SecuAudit v2.0</div>
        </div>
      </div>

      {/* 메뉴 항목 순회 렌더링 */}
      {NAV.map(({ id, Icon, label }) => {
        const active = page === id; // 현재 페이지 여부
        return (
          <button
            key={id}
            onClick={() => setPage(id)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "10px 16px",
              border: "none",
              // 활성 메뉴에만 왼쪽 강조선(2px) 적용
              borderLeft: `2px solid ${active ? "var(--color-border-info)" : "transparent"}`,
              background: active ? "var(--color-background-info)" : "transparent",
              color: active ? "var(--color-text-info)" : "var(--color-text-secondary)",
              cursor: "pointer",
              fontSize: "13px",
              fontWeight: active ? 500 : 400,
              width: "100%",
              textAlign: "left",
            }}
          >
            <Icon size={14} />
            {label}
          </button>
        );
      })}

      {/* 하단 플랜 정보 */}
      <div
        style={{
          marginTop: "auto",
          padding: "12px 16px",
          borderTop: "0.5px solid var(--color-border-tertiary)",
          fontSize: "11px",
          color: "var(--color-text-tertiary)",
        }}
      >
        <div>플랜: STANDARD</div>
        <div>진단 잔여: 무제한</div>
      </div>
    </nav>
  );
}

// ─────────────────────────────────────────────
// 12. 대시보드 페이지
//     — KPI 4개 + 자산별 진단 현황 + 빠른 액션
// ─────────────────────────────────────────────
function DashboardPage({ startDiagnosis, setPage }) {
  // KPI 카드 데이터 정의
  const kpis = [
    { label: "등록 자산",     value: "3",   sub: "서버 3대",        color: "var(--color-text-primary)"  },
    { label: "이번 달 진단",  value: "5",   sub: "전월 대비 +2",    color: "var(--color-text-success)"  },
    { label: "미조치 취약점", value: "18",  sub: "치명 3건 포함",   color: "var(--color-text-danger)"   },
    { label: "ISMS-P 준수율", value: "62%", sub: "전월 대비 +4%",   color: "var(--color-text-warning)"  },
  ];

  return (
    <div>
      <h2 style={{ margin: "0 0 18px", fontWeight: 500, fontSize: "18px" }}>대시보드</h2>

      {/* KPI 요약 카드 4열 그리드 */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
          gap: "10px",
          marginBottom: "16px",
        }}
      >
        {kpis.map((k) => (
          <div
            key={k.label}
            style={{
              background: "var(--color-background-secondary)",
              borderRadius: "var(--border-radius-md)",
              padding: "14px",
            }}
          >
            <div style={{ fontSize: "11px", color: "var(--color-text-secondary)", marginBottom: "4px" }}>
              {k.label}
            </div>
            <div style={{ fontSize: "22px", fontWeight: 500, color: k.color }}>
              {k.value}
            </div>
            <div style={{ fontSize: "10px", color: "var(--color-text-tertiary)", marginTop: "2px" }}>
              {k.sub}
            </div>
          </div>
        ))}
      </div>

      {/* 자산별 진단 현황 카드 */}
      <div
        style={{
          background: "var(--color-background-primary)",
          border: "0.5px solid var(--color-border-tertiary)",
          borderRadius: "var(--border-radius-lg)",
          padding: "14px 16px",
          marginBottom: "12px",
        }}
      >
        {/* 헤더: 타이틀 + 전체 보기 링크 */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
          <div style={{ fontWeight: 500 }}>자산 진단 현황</div>
          <button
            onClick={() => setPage("assets")}
            style={{ fontSize: "11px", border: "none", background: "none", color: "var(--color-text-info)", cursor: "pointer" }}
          >
            전체 보기
          </button>
        </div>

        {/* 자산 목록 순회 렌더링 */}
        {ASSETS_DATA.map((a) => (
          <div
            key={a.id}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              padding: "8px 0",
              borderTop: "0.5px solid var(--color-border-tertiary)",
            }}
          >
            {/* 자산 아이콘 + 이름/OS 정보 */}
            <Server size={13} style={{ color: "var(--color-text-secondary)", flexShrink: 0 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 500, fontSize: "12px" }}>{a.name}</div>
              <div style={{ fontSize: "10px", color: "var(--color-text-secondary)" }}>
                {a.os} · {a.ip}
              </div>
            </div>

            {/* 진단 완료된 자산: 점수 + 심각도 뱃지 + 재진단 버튼 */}
            {a.status === "done" ? (
              <>
                <div style={{ fontWeight: 500, color: scoreColor(a.score), fontSize: "15px", minWidth: "34px", textAlign: "right" }}>
                  {a.score}
                </div>
                <SevBadges a={a} />
                <button
                  onClick={() => startDiagnosis(a)}
                  style={{ fontSize: "10px", padding: "2px 7px", border: "0.5px solid var(--color-border-secondary)", borderRadius: "var(--border-radius-md)", background: "transparent", color: "var(--color-text-secondary)", cursor: "pointer" }}
                >
                  재진단
                </button>
              </>
            ) : (
              /* 미진단 자산: 진단 시작 버튼 강조 */
              <button
                onClick={() => startDiagnosis(a)}
                style={{ fontSize: "11px", padding: "3px 9px", border: "0.5px solid var(--color-border-info)", borderRadius: "var(--border-radius-md)", background: "var(--color-background-info)", color: "var(--color-text-info)", cursor: "pointer", fontWeight: 500 }}
              >
                진단 시작
              </button>
            )}
          </div>
        ))}
      </div>

      {/* 빠른 액션 카드 2열 */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
        <QuickCard
          Icon={Plus}
          title="새 자산 등록"
          desc="서버, 네트워크 장비 추가"
          onClick={() => setPage("assets")}
        />
        <QuickCard
          Icon={Activity}
          title="서버 진단 시작"
          desc="스크립트 다운로드 → 업로드"
          onClick={() => setPage("diagnosis")}
        />
      </div>
    </div>
  );
}

// 대시보드 빠른 액션 카드 (공통)
function QuickCard({ Icon, title, desc, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        display: "flex",
        alignItems: "center",
        gap: "12px",
        padding: "12px 14px",
        background: "var(--color-background-primary)",
        border: "0.5px solid var(--color-border-tertiary)",
        borderRadius: "var(--border-radius-lg)",
        cursor: "pointer",
        textAlign: "left",
        width: "100%",
      }}
    >
      {/* 아이콘 배경 원형 */}
      <div
        style={{
          padding: "7px",
          background: "var(--color-background-info)",
          borderRadius: "8px",
          color: "var(--color-text-info)",
          flexShrink: 0,
        }}
      >
        <Icon size={15} />
      </div>
      <div>
        <div style={{ fontWeight: 500, fontSize: "12px", marginBottom: "2px" }}>{title}</div>
        <div style={{ fontSize: "10px", color: "var(--color-text-secondary)" }}>{desc}</div>
      </div>
    </button>
  );
}

// ─────────────────────────────────────────────
// 13. 자산 관리 페이지
//     — 자산 목록 + 자산별 스크립트 다운로드 인라인 패널
// ─────────────────────────────────────────────
function AssetsPage({ startDiagnosis }) {
  // 자산 추가 모달 표시 여부
  const [showAddModal, setShowAddModal] = useState(false);

  return (
    <div>
      {/* 헤더: 타이틀 + 자산 추가 버튼 */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "18px" }}>
        <h2 style={{ margin: 0, fontWeight: 500, fontSize: "18px" }}>자산 관리</h2>
        <button
          onClick={() => setShowAddModal(true)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "5px",
            padding: "6px 12px",
            border: "0.5px solid var(--color-border-info)",
            borderRadius: "var(--border-radius-md)",
            background: "var(--color-background-info)",
            color: "var(--color-text-info)",
            cursor: "pointer",
            fontWeight: 500,
            fontSize: "12px",
          }}
        >
          <Plus size={13} /> 자산 추가
        </button>
      </div>

      {/* 자산 카드 목록 */}
      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        {ASSETS_DATA.map((a) => (
          <AssetCard key={a.id} asset={a} onStart={startDiagnosis} />
        ))}
      </div>

      {/* 자산 추가 모달 (showAddModal 상태일 때만 렌더링) */}
      {showAddModal && <AddAssetModal onClose={() => setShowAddModal(false)} />}
    </div>
  );
}

// ─────────────────────────────────────────────
// 14. 자산 카드 컴포넌트
//     — 핵심 개선: "스크립트 보기" 토글 시 자산 유형에 맞는
//       스크립트 파일명 + 전송 명령어 + 실행 명령어를 인라인 표시
// ─────────────────────────────────────────────
function AssetCard({ asset, onStart }) {
  // 스크립트 안내 패널 열림 여부
  const [scriptOpen, setScriptOpen] = useState(false);
  const [copied, setCopied] = useState(false); // 명령어 복사 완료 상태

  const script = SCRIPTS[asset.type]; // 자산 유형에 맞는 스크립트 정보 추출

  // 자산 유형별 색상 팔레트 정의
  const typeStyle = {
    linux:   { bg: "#E1F5EE", color: "#0F6E56", label: "Linux"   },
    windows: { bg: "#E6F1FB", color: "#185FA5", label: "Windows" },
    network: { bg: "#FAEEDA", color: "#854F0B", label: "Network" },
  }[asset.type];

  // 명령어 복사 시뮬레이션 (실제 환경에서는 navigator.clipboard 사용)
  const handleCopy = () => {
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div
      style={{
        background: "var(--color-background-primary)",
        border: "0.5px solid var(--color-border-tertiary)",
        borderRadius: "var(--border-radius-lg)",
        padding: "14px 16px",
      }}
    >
      {/* 자산 헤더 행 */}
      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
        {/* 자산 유형 아이콘 */}
        <div
          style={{
            width: "34px",
            height: "34px",
            borderRadius: "8px",
            background: typeStyle.bg,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <Server size={16} style={{ color: typeStyle.color }} />
        </div>

        {/* 자산 이름 + OS 정보 */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span style={{ fontWeight: 500, fontSize: "13px" }}>{asset.name}</span>
            {/* 자산 유형 뱃지 */}
            <span
              style={{
                fontSize: "9px",
                padding: "1px 5px",
                borderRadius: "10px",
                background: typeStyle.bg,
                color: typeStyle.color,
                fontWeight: 500,
              }}
            >
              {typeStyle.label}
            </span>
          </div>
          <div style={{ fontSize: "10px", color: "var(--color-text-secondary)" }}>
            {asset.os} · {asset.ip}
          </div>
        </div>

        {/* 오른쪽 액션 버튼 묶음 */}
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          {/* 진단 완료된 자산은 점수 표시 */}
          {asset.status === "done" && (
            <div style={{ fontWeight: 500, color: scoreColor(asset.score), fontSize: "14px" }}>
              {asset.score}점
            </div>
          )}

          {/* 스크립트 다운로드 토글 버튼 — 핵심 개선 포인트 */}
          <button
            onClick={() => setScriptOpen(!scriptOpen)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "4px",
              fontSize: "11px",
              padding: "3px 8px",
              border: `0.5px solid ${scriptOpen ? "var(--color-border-info)" : "var(--color-border-secondary)"}`,
              borderRadius: "var(--border-radius-md)",
              background: scriptOpen ? "var(--color-background-info)" : "transparent",
              color: scriptOpen ? "var(--color-text-info)" : "var(--color-text-secondary)",
              cursor: "pointer",
            }}
          >
            <Download size={11} /> 스크립트
          </button>

          {/* 진단 시작 / 재진단 버튼 */}
          <button
            onClick={() => onStart(asset)}
            style={{
              fontSize: "11px",
              padding: "3px 9px",
              border: `0.5px solid ${asset.status === "pending" ? "var(--color-border-info)" : "var(--color-border-tertiary)"}`,
              borderRadius: "var(--border-radius-md)",
              background: asset.status === "pending" ? "var(--color-background-info)" : "transparent",
              color: asset.status === "pending" ? "var(--color-text-info)" : "var(--color-text-secondary)",
              cursor: "pointer",
              fontWeight: asset.status === "pending" ? 500 : 400,
            }}
          >
            {asset.status === "pending" ? "진단 시작" : "재진단"}
          </button>
        </div>
      </div>

      {/* 스크립트 안내 패널 (scriptOpen 토글 시 표시) */}
      {scriptOpen && (
        <div
          style={{
            marginTop: "12px",
            padding: "12px",
            background: "var(--color-background-tertiary)",
            borderRadius: "var(--border-radius-md)",
            fontSize: "12px",
          }}
        >
          {/* 스텝 1: 스크립트 파일 다운로드 */}
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
            <StepCircle n="1" />
            <div style={{ flex: 1 }}>
              <div style={{ color: "var(--color-text-secondary)", fontSize: "10px", marginBottom: "4px" }}>스크립트 파일 다운로드</div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "5px 8px",
                  background: "var(--color-background-primary)",
                  border: "0.5px solid var(--color-border-tertiary)",
                  borderRadius: "var(--border-radius-md)",
                  fontFamily: "var(--font-mono)",
                  fontSize: "11px",
                }}
              >
                <span style={{ flex: 1 }}>{script.file}</span>
                <Download size={12} style={{ color: "var(--color-text-info)", cursor: "pointer" }} />
              </div>
            </div>
          </div>

          {/* 스텝 2: 서버로 파일 전송 명령어 */}
          <div style={{ display: "flex", alignItems: "flex-start", gap: "8px", marginBottom: "8px" }}>
            <StepCircle n="2" />
            <div style={{ flex: 1 }}>
              <div style={{ color: "var(--color-text-secondary)", fontSize: "10px", marginBottom: "4px" }}>
                {asset.type === "linux" ? "SCP로 서버에 전송" : "서버에 파일 복사"}
              </div>
              <div
                style={{
                  fontFamily: "var(--font-mono)",
                  padding: "6px 8px",
                  background: "#111827",
                  color: "#34d399",
                  borderRadius: "var(--border-radius-md)",
                  fontSize: "11px",
                  wordBreak: "break-all",
                }}
              >
                {script.scp(asset.ip)}
              </div>
            </div>
          </div>

          {/* 스텝 3: 스크립트 실행 명령어 (복사 버튼 포함) */}
          <div style={{ display: "flex", alignItems: "flex-start", gap: "8px", marginBottom: "8px" }}>
            <StepCircle n="3" />
            <div style={{ flex: 1 }}>
              <div style={{ color: "var(--color-text-secondary)", fontSize: "10px", marginBottom: "4px" }}>스크립트 실행</div>
              <div
                style={{
                  position: "relative",
                  fontFamily: "var(--font-mono)",
                  padding: "6px 30px 6px 8px",
                  background: "#111827",
                  color: "#60a5fa",
                  borderRadius: "var(--border-radius-md)",
                  fontSize: "11px",
                  wordBreak: "break-all",
                }}
              >
                {script.cmd}
                {/* 복사 버튼 */}
                <button
                  onClick={handleCopy}
                  style={{ position: "absolute", right: "6px", top: "6px", border: "none", background: "none", cursor: "pointer", color: copied ? "#34d399" : "#60a5fa", padding: 0 }}
                >
                  {copied ? <CheckCircle size={12} /> : <Copy size={12} />}
                </button>
              </div>
            </div>
          </div>

          {/* 결과 파일 안내 */}
          <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "var(--color-text-secondary)", fontSize: "10px" }}>
            <CheckCircle size={11} style={{ color: "var(--color-text-success)", flexShrink: 0 }} />
            {script.items}개 항목 점검 완료 시 {script.output} 생성 → 위 "진단 시작"에서 업로드
          </div>
        </div>
      )}

      {/* 마지막 진단 결과 요약 (완료된 자산, 스크립트 패널 닫힌 상태에서만) */}
      {asset.status === "done" && !scriptOpen && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            marginTop: "8px",
            paddingTop: "8px",
            borderTop: "0.5px solid var(--color-border-tertiary)",
          }}
        >
          <SevBadges a={asset} />
          <span style={{ fontSize: "10px", color: "var(--color-text-tertiary)", marginLeft: "auto" }}>
            최근 진단: {asset.lastScan}
          </span>
        </div>
      )}
    </div>
  );
}

// 단계 숫자 원형 뱃지 (스크립트 안내 스텝 번호용)
function StepCircle({ n }) {
  return (
    <div
      style={{
        width: "18px",
        height: "18px",
        borderRadius: "50%",
        background: "var(--color-background-info)",
        color: "var(--color-text-info)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: "10px",
        fontWeight: 500,
        flexShrink: 0,
        marginTop: "2px",
      }}
    >
      {n}
    </div>
  );
}

// 자산 추가 인라인 모달 (position:fixed 대신 렌더링 래퍼 방식)
function AddAssetModal({ onClose }) {
  return (
    // 모달 배경 오버레이 — min-height 지정으로 iframe 높이 유지
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.35)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 200,
      }}
    >
      <div
        style={{
          background: "var(--color-background-primary)",
          border: "0.5px solid var(--color-border-tertiary)",
          borderRadius: "var(--border-radius-lg)",
          padding: "20px",
          width: "300px",
        }}
      >
        <div style={{ fontWeight: 500, marginBottom: "14px" }}>새 자산 등록</div>
        {/* 폼 필드 3개 */}
        {[
          { label: "자산명", placeholder: "prod-web-02" },
          { label: "IP 주소", placeholder: "192.168.1.xxx" },
        ].map((f) => (
          <div key={f.label} style={{ marginBottom: "10px" }}>
            <label style={{ display: "block", fontSize: "11px", color: "var(--color-text-secondary)", marginBottom: "4px" }}>
              {f.label}
            </label>
            <input
              placeholder={f.placeholder}
              style={{ width: "100%", boxSizing: "border-box" }}
            />
          </div>
        ))}
        <div style={{ marginBottom: "14px" }}>
          <label style={{ display: "block", fontSize: "11px", color: "var(--color-text-secondary)", marginBottom: "4px" }}>
            자산 유형
          </label>
          <select style={{ width: "100%" }}>
            <option value="linux">Linux 서버</option>
            <option value="windows">Windows 서버</option>
            <option value="network">네트워크 장비</option>
          </select>
        </div>
        {/* 하단 버튼 */}
        <div style={{ display: "flex", gap: "8px" }}>
          <button
            onClick={onClose}
            style={{ flex: 1, padding: "8px", border: "0.5px solid var(--color-border-secondary)", borderRadius: "var(--border-radius-md)", background: "transparent", cursor: "pointer" }}
          >
            취소
          </button>
          <button
            onClick={onClose}
            style={{ flex: 1, padding: "8px", border: "0.5px solid var(--color-border-info)", borderRadius: "var(--border-radius-md)", background: "var(--color-background-info)", color: "var(--color-text-info)", cursor: "pointer", fontWeight: 500 }}
          >
            등록
          </button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// 15. 서버 진단 페이지 — 5단계 위저드
//     단계: 0(자산선택) → 1(스크립트) → 2(업로드) → 3(분석중) → 4(완료)
//     핵심 개선: 기존 단순 업로드 폼을 단계별 안내 UI로 전면 재설계
// ─────────────────────────────────────────────
function DiagnosisPage({ step, setStep, asset, setAsset, onUpload, analyzing, progress, setPage }) {
  // 위저드 단계 레이블 배열
  const STEPS = ["자산 선택", "스크립트 다운로드", "결과 업로드", "AI 분석", "완료"];

  return (
    <div>
      <h2 style={{ margin: "0 0 20px", fontWeight: 500, fontSize: "18px" }}>서버 진단</h2>

      {/* 진행 단계 표시 바 (progress stepper) */}
      <div style={{ display: "flex", alignItems: "flex-start", marginBottom: "24px" }}>
        {STEPS.map((s, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", flex: 1 }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "4px" }}>
              {/* 단계 원형 버튼 */}
              <div
                style={{
                  width: "26px",
                  height: "26px",
                  borderRadius: "50%",
                  border: `2px solid ${i <= step ? "var(--color-border-info)" : "var(--color-border-tertiary)"}`,
                  background: i < step ? "var(--color-background-info)" : "var(--color-background-primary)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {/* 완료된 단계는 체크 아이콘, 현재/미래는 숫자 */}
                {i < step ? (
                  <CheckCircle size={13} style={{ color: "var(--color-text-info)" }} />
                ) : (
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 500,
                      color: i === step ? "var(--color-text-info)" : "var(--color-text-tertiary)",
                    }}
                  >
                    {i + 1}
                  </span>
                )}
              </div>
              {/* 단계 레이블 */}
              <span
                style={{
                  fontSize: "9px",
                  color: i <= step ? "var(--color-text-info)" : "var(--color-text-tertiary)",
                  fontWeight: i === step ? 500 : 400,
                  textAlign: "center",
                  whiteSpace: "nowrap",
                }}
              >
                {s}
              </span>
            </div>
            {/* 단계 사이 연결선 (마지막 단계 제외) */}
            {i < STEPS.length - 1 && (
              <div
                style={{
                  flex: 1,
                  height: "1px",
                  background: i < step ? "var(--color-border-info)" : "var(--color-border-tertiary)",
                  margin: "0 4px",
                  marginBottom: "18px",
                }}
              />
            )}
          </div>
        ))}
      </div>

      {/* 단계별 콘텐츠 조건부 렌더링 */}
      {step === 0 && <DiagStep0 onSelect={(a) => { setAsset(a); setStep(1); }} />}
      {step === 1 && asset && <DiagStep1 asset={asset} onNext={() => setStep(2)} />}
      {step === 2 && asset && <DiagStep2 asset={asset} onUpload={onUpload} />}
      {step === 3 && <DiagStep3 progress={progress} />}
      {step === 4 && <DiagStep4 asset={asset} setPage={setPage} />}
    </div>
  );
}

// 위저드 0단계: 자산 선택
function DiagStep0({ onSelect }) {
  return (
    <div
      style={{
        background: "var(--color-background-primary)",
        border: "0.5px solid var(--color-border-tertiary)",
        borderRadius: "var(--border-radius-lg)",
        padding: "18px",
      }}
    >
      <div style={{ fontWeight: 500, marginBottom: "4px" }}>진단 대상 자산 선택</div>
      <div style={{ fontSize: "11px", color: "var(--color-text-secondary)", marginBottom: "14px" }}>
        진단할 서버를 선택하세요. 자산 유형에 맞는 스크립트를 자동으로 안내합니다.
      </div>
      {/* 자산 목록 버튼 */}
      {ASSETS_DATA.map((a) => (
        <button
          key={a.id}
          onClick={() => onSelect(a)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            padding: "10px 12px",
            border: "0.5px solid var(--color-border-tertiary)",
            borderRadius: "var(--border-radius-md)",
            background: "transparent",
            cursor: "pointer",
            width: "100%",
            marginBottom: "6px",
            textAlign: "left",
          }}
        >
          <Server size={14} style={{ color: "var(--color-text-secondary)", flexShrink: 0 }} />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 500, fontSize: "12px" }}>{a.name}</div>
            <div style={{ fontSize: "10px", color: "var(--color-text-secondary)" }}>{a.os} · {a.ip}</div>
          </div>
          {/* 마지막 진단 날짜 또는 미진단 표시 */}
          {a.status === "done" ? (
            <span style={{ fontSize: "10px", color: "var(--color-text-tertiary)" }}>최근: {a.lastScan}</span>
          ) : (
            <span
              style={{
                fontSize: "10px",
                padding: "1px 6px",
                background: "var(--color-background-warning)",
                color: "var(--color-text-warning)",
                borderRadius: "3px",
              }}
            >
              미진단
            </span>
          )}
          <ChevronRight size={13} style={{ color: "var(--color-text-tertiary)" }} />
        </button>
      ))}
    </div>
  );
}

// 위저드 1단계: 스크립트 다운로드 안내
//   — 기존 서비스에 없던 핵심 흐름을 4단계 안내로 명확화
function DiagStep1({ asset, onNext }) {
  const script = SCRIPTS[asset.type]; // 자산 유형에 맞는 스크립트 정보
  const [copied, setCopied] = useState(""); // 복사 완료된 명령어 ID 추적

  const handleCopy = (id) => {
    setCopied(id);
    setTimeout(() => setCopied(""), 1500);
  };

  return (
    <div
      style={{
        background: "var(--color-background-primary)",
        border: "0.5px solid var(--color-border-tertiary)",
        borderRadius: "var(--border-radius-lg)",
        padding: "18px",
      }}
    >
      {/* 헤더: 자산명 강조 표시 */}
      <div style={{ fontWeight: 500, marginBottom: "2px" }}>
        스크립트 다운로드 —{" "}
        <span style={{ color: "var(--color-text-info)" }}>{asset.name}</span>
      </div>
      <div style={{ fontSize: "11px", color: "var(--color-text-secondary)", marginBottom: "18px" }}>
        {asset.type === "linux" ? "Linux 서버용" : "Windows Server용"} 진단 스크립트 · {script.items}개 항목
      </div>

      {/* 안내 스텝 1: 스크립트 파일 다운로드 */}
      <GuideStep num="1" title="스크립트 파일 다운로드">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            padding: "7px 10px",
            background: "var(--color-background-tertiary)",
            borderRadius: "var(--border-radius-md)",
            fontFamily: "var(--font-mono)",
            fontSize: "11px",
          }}
        >
          <span style={{ flex: 1 }}>{script.file}</span>
          {/* 다운로드 버튼 */}
          <button
            style={{
              display: "flex",
              alignItems: "center",
              gap: "3px",
              fontSize: "10px",
              padding: "2px 7px",
              border: "0.5px solid var(--color-border-info)",
              borderRadius: "4px",
              background: "var(--color-background-info)",
              color: "var(--color-text-info)",
              cursor: "pointer",
              fontWeight: 500,
            }}
          >
            <Download size={10} /> 다운로드
          </button>
        </div>
      </GuideStep>

      {/* 안내 스텝 2: 서버에 파일 전송 */}
      <GuideStep num="2" title={asset.type === "linux" ? "서버에 SCP 전송" : "서버에 파일 복사"}>
        <CodeBlock color="#34d399" cmd={script.scp(asset.ip)} id="scp" copied={copied} onCopy={handleCopy} />
      </GuideStep>

      {/* 안내 스텝 3: 스크립트 실행 */}
      <GuideStep num="3" title="스크립트 실행 (관리자 권한)">
        <CodeBlock color="#60a5fa" cmd={script.cmd} id="run" copied={copied} onCopy={handleCopy} />
      </GuideStep>

      {/* 안내 스텝 4: 결과 파일 확인 */}
      <GuideStep num="4" title="결과 파일 확인">
        <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11px", color: "var(--color-text-secondary)" }}>
          <CheckCircle size={12} style={{ color: "var(--color-text-success)", flexShrink: 0 }} />
          실행 완료 후{" "}
          <code style={{ fontFamily: "var(--font-mono)", background: "var(--color-background-tertiary)", padding: "1px 4px", borderRadius: "3px" }}>
            {script.output}
          </code>
          파일이 생성됩니다
        </div>
      </GuideStep>

      {/* 다음 단계 이동 버튼 */}
      <button
        onClick={onNext}
        style={{
          marginTop: "16px",
          width: "100%",
          padding: "10px",
          border: "0.5px solid var(--color-border-info)",
          borderRadius: "var(--border-radius-md)",
          background: "var(--color-background-info)",
          color: "var(--color-text-info)",
          cursor: "pointer",
          fontWeight: 500,
          fontSize: "13px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "6px",
        }}
      >
        스크립트 실행 완료 · 결과 파일 업로드로 이동 <ChevronRight size={14} />
      </button>
    </div>
  );
}

// 안내 스텝 레이아웃 공통 컴포넌트
function GuideStep({ num, title, children }) {
  return (
    <div style={{ display: "flex", gap: "10px", marginBottom: "14px" }}>
      {/* 스텝 번호 원형 */}
      <div
        style={{
          width: "20px",
          height: "20px",
          borderRadius: "50%",
          background: "var(--color-background-info)",
          color: "var(--color-text-info)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "10px",
          fontWeight: 500,
          flexShrink: 0,
          marginTop: "1px",
        }}
      >
        {num}
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: "12px", fontWeight: 500, marginBottom: "5px" }}>{title}</div>
        {children}
      </div>
    </div>
  );
}

// 명령어 코드 블록 (복사 버튼 포함)
function CodeBlock({ color, cmd, id, copied, onCopy }) {
  return (
    <div
      style={{
        position: "relative",
        fontFamily: "var(--font-mono)",
        padding: "7px 30px 7px 10px",
        background: "#111827",
        color,
        borderRadius: "var(--border-radius-md)",
        fontSize: "11px",
        wordBreak: "break-all",
      }}
    >
      {cmd}
      {/* 복사 버튼 */}
      <button
        onClick={() => onCopy(id)}
        style={{ position: "absolute", right: "7px", top: "7px", border: "none", background: "none", cursor: "pointer", color: copied === id ? "#34d399" : color, padding: 0 }}
      >
        {copied === id ? <CheckCircle size={12} /> : <Copy size={12} />}
      </button>
    </div>
  );
}

// 위저드 2단계: 결과 파일 업로드
function DiagStep2({ asset, onUpload }) {
  const [dragging, setDragging] = useState(false);  // 드래그 오버 상태
  const [file, setFile] = useState(null);            // 선택된 파일 정보
  const script = SCRIPTS[asset.type];

  // 드롭 이벤트 처리 — 실제 파일 객체 대신 이름만 저장
  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files[0];
    setFile({ name: dropped?.name || script.output });
  };

  // 클릭으로 파일 선택 시뮬레이션
  const handleClick = () => {
    if (!file) setFile({ name: script.output });
  };

  return (
    <div
      style={{
        background: "var(--color-background-primary)",
        border: "0.5px solid var(--color-border-tertiary)",
        borderRadius: "var(--border-radius-lg)",
        padding: "18px",
      }}
    >
      <div style={{ fontWeight: 500, marginBottom: "4px" }}>결과 파일 업로드</div>
      <div style={{ fontSize: "11px", color: "var(--color-text-secondary)", marginBottom: "16px" }}>
        스크립트 실행 후 생성된{" "}
        <code style={{ fontFamily: "var(--font-mono)", background: "var(--color-background-tertiary)", padding: "1px 4px", borderRadius: "3px" }}>
          {script.output}
        </code>{" "}
        파일을 업로드하세요
      </div>

      {/* 드래그 앤 드롭 업로드 영역 */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={handleClick}
        style={{
          border: `1px dashed ${dragging ? "var(--color-border-info)" : "var(--color-border-secondary)"}`,
          borderRadius: "var(--border-radius-lg)",
          padding: "28px 16px",
          textAlign: "center",
          cursor: "pointer",
          background: dragging ? "var(--color-background-info)" : "transparent",
          marginBottom: "12px",
        }}
      >
        {file ? (
          // 파일 선택 완료 상태
          <div>
            <CheckCircle size={26} style={{ color: "var(--color-text-success)", margin: "0 auto 8px", display: "block" }} />
            <div style={{ fontWeight: 500, fontSize: "13px", marginBottom: "2px" }}>{file.name}</div>
            <div style={{ fontSize: "11px", color: "var(--color-text-secondary)" }}>파일이 선택되었습니다</div>
          </div>
        ) : (
          // 파일 미선택 상태
          <div>
            <Upload size={26} style={{ color: "var(--color-text-tertiary)", margin: "0 auto 8px", display: "block" }} />
            <div style={{ fontWeight: 500, fontSize: "13px", marginBottom: "4px" }}>파일을 드래그하거나 클릭하여 선택</div>
            <div style={{ fontSize: "11px", color: "var(--color-text-secondary)" }}>지원 형식: .json · 최대 100MB</div>
          </div>
        )}
      </div>

      {/* 개인정보 보호 안내 */}
      <div
        style={{
          display: "flex",
          gap: "6px",
          fontSize: "11px",
          color: "var(--color-text-secondary)",
          background: "var(--color-background-secondary)",
          padding: "8px 10px",
          borderRadius: "var(--border-radius-md)",
          marginBottom: "14px",
        }}
      >
        <Info size={12} style={{ color: "var(--color-text-info)", flexShrink: 0, marginTop: "1px" }} />
        업로드된 파일은 분석 완료 즉시 파기됩니다. 전송은 TLS 1.3으로 암호화됩니다.
      </div>

      {/* 분석 시작 버튼 — 파일 선택 전에는 비활성 */}
      <button
        onClick={onUpload}
        disabled={!file}
        style={{
          width: "100%",
          padding: "10px",
          border: "0.5px solid var(--color-border-info)",
          borderRadius: "var(--border-radius-md)",
          background: file ? "var(--color-background-info)" : "var(--color-background-tertiary)",
          color: file ? "var(--color-text-info)" : "var(--color-text-tertiary)",
          cursor: file ? "pointer" : "not-allowed",
          fontWeight: 500,
          fontSize: "13px",
        }}
      >
        AI 분석 시작
      </button>
    </div>
  );
}

// 위저드 3단계: AI 분석 진행 중 (애니메이션 프로그레스 바)
function DiagStep3({ progress }) {
  // 진행률 구간별 분석 메시지 (사용자 피드백 향상)
  const phaseMsg = (() => {
    if (progress < 20) return "파일 파싱 및 데이터 검증 중...";
    if (progress < 40) return `${SCRIPTS.linux.items}개 항목 취약점 분류 중...`;
    if (progress < 60) return "KISA 기술적 취약점 가이드 매핑 중...";
    if (progress < 80) return "ISMS-P 통제항목 연계 분석 중...";
    return "AI 분석 보고서 생성 중...";
  })();

  return (
    <div
      style={{
        background: "var(--color-background-primary)",
        border: "0.5px solid var(--color-border-tertiary)",
        borderRadius: "var(--border-radius-lg)",
        padding: "40px 20px",
        textAlign: "center",
      }}
    >
      {/* 아이콘 */}
      <div
        style={{
          width: "48px",
          height: "48px",
          borderRadius: "50%",
          background: "var(--color-background-info)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          margin: "0 auto 16px",
        }}
      >
        <Activity size={22} style={{ color: "var(--color-text-info)" }} />
      </div>

      <div style={{ fontWeight: 500, fontSize: "16px", marginBottom: "4px" }}>AI 분석 진행 중</div>
      <div style={{ fontSize: "12px", color: "var(--color-text-secondary)", marginBottom: "24px" }}>{phaseMsg}</div>

      {/* 프로그레스 바 */}
      <div
        style={{
          background: "var(--color-background-secondary)",
          borderRadius: "4px",
          height: "6px",
          maxWidth: "380px",
          margin: "0 auto 8px",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${progress}%`,
            background: "var(--color-background-info)",
            borderRadius: "4px",
            transition: "width 0.08s linear",
          }}
        />
      </div>
      <div style={{ fontSize: "12px", color: "var(--color-text-tertiary)" }}>{Math.round(progress)}%</div>
    </div>
  );
}

// 위저드 4단계: 분석 완료 + 보고서 이동
function DiagStep4({ asset, setPage }) {
  return (
    <div
      style={{
        background: "var(--color-background-primary)",
        border: "0.5px solid var(--color-border-tertiary)",
        borderRadius: "var(--border-radius-lg)",
        padding: "32px 20px",
        textAlign: "center",
      }}
    >
      <CheckCircle size={38} style={{ color: "var(--color-text-success)", margin: "0 auto 12px", display: "block" }} />
      <div style={{ fontWeight: 500, fontSize: "16px", marginBottom: "6px" }}>분석 완료</div>
      <div style={{ fontSize: "12px", color: "var(--color-text-secondary)", marginBottom: "20px" }}>
        {asset?.name || "prod-web-01"} · 20개 항목 점검 완료 · 보안 점수{" "}
        <strong style={{ color: "#E24B4A" }}>58점</strong>
      </div>

      {/* 심각도별 결과 요약 뱃지 */}
      <div style={{ display: "flex", justifyContent: "center", gap: "8px", marginBottom: "24px" }}>
        {[["치명", 3, "#FCEBEB", "#A32D2D"], ["높음", 5, "#FAEEDA", "#854F0B"], ["보통", 8, "#E6F1FB", "#185FA5"], ["낮음", 4, "#EAF3DE", "#3B6D11"]].map(
          ([l, v, bg, c]: [string, number, string, string]) => (
            <div key={l} style={{ padding: "6px 12px", borderRadius: "var(--border-radius-md)", background: bg, textAlign: "center" }}>
              <div style={{ fontWeight: 500, color: c, fontSize: "16px" }}>{v}</div>
              <div style={{ fontSize: "10px", color: c }}>{l}</div>
            </div>
          )
        )}
      </div>

      {/* 보고서 보기 버튼 */}
      <button
        onClick={() => setPage("report")}
        style={{
          padding: "10px 24px",
          border: "0.5px solid var(--color-border-info)",
          borderRadius: "var(--border-radius-md)",
          background: "var(--color-background-info)",
          color: "var(--color-text-info)",
          cursor: "pointer",
          fontWeight: 500,
          fontSize: "14px",
          display: "inline-flex",
          alignItems: "center",
          gap: "6px",
        }}
      >
        <FileText size={14} /> 상세 보고서 보기
      </button>
    </div>
  );
}

// ─────────────────────────────────────────────
// 16. 보고서 페이지 — 4탭 구조
//     총평 / 상세분석 / 매트릭스+차트 / ISMS-P 매핑
//     핵심 개선: 기존 단순 목록을 체계적인 탭 기반 보고서로 재설계
// ─────────────────────────────────────────────
function ReportPage() {
  const [tab, setTab] = useState("summary"); // 현재 활성 탭

  // 탭 정의 — id + 레이블 + 아이콘
  const TABS = [
    { id: "summary", label: "총평",           Icon: Shield    },
    { id: "detail",  label: "상세 분석",      Icon: List      },
    { id: "matrix",  label: "매트릭스·차트",   Icon: BarChart2 },
    { id: "isms",    label: "ISMS-P 매핑",     Icon: MapIcon   },
  ];

  return (
    <div>
      {/* 보고서 메타 헤더 카드 */}
      <div
        style={{
          background: "var(--color-background-primary)",
          border: "0.5px solid var(--color-border-tertiary)",
          borderRadius: "var(--border-radius-lg)",
          padding: "14px 18px",
          marginBottom: "14px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
        }}
      >
        <div>
          <div style={{ fontSize: "10px", color: "var(--color-text-tertiary)", marginBottom: "3px" }}>
            CERT Security Lab · 기술적 취약점 분석 보고서
          </div>
          <h2 style={{ margin: "0 0 3px", fontWeight: 500, fontSize: "17px" }}>prod-web-01 취약점 진단 결과</h2>
          <div style={{ fontSize: "11px", color: "var(--color-text-secondary)" }}>
            진단일: 2026-05-15 · OS: CentOS 7.9 · IP: 192.168.1.100 · KISA 취약점 가이드 v5.0
          </div>
        </div>
        {/* PDF 다운로드 버튼 */}
        <button
          style={{
            display: "flex",
            alignItems: "center",
            gap: "4px",
            padding: "5px 10px",
            border: "0.5px solid var(--color-border-secondary)",
            borderRadius: "var(--border-radius-md)",
            background: "transparent",
            cursor: "pointer",
            fontSize: "11px",
          }}
        >
          <Download size={12} /> PDF
        </button>
      </div>

      {/* 탭 네비게이션 바 */}
      <div
        style={{
          display: "flex",
          gap: "2px",
          background: "var(--color-background-secondary)",
          padding: "4px",
          borderRadius: "var(--border-radius-lg)",
          width: "fit-content",
          marginBottom: "14px",
        }}
      >
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "4px",
              padding: "6px 11px",
              border: "none",
              borderRadius: "var(--border-radius-md)",
              background: tab === id ? "var(--color-background-primary)" : "transparent",
              color: tab === id ? "var(--color-text-primary)" : "var(--color-text-secondary)",
              cursor: "pointer",
              fontSize: "12px",
              fontWeight: tab === id ? 500 : 400,
            }}
          >
            <Icon size={12} /> {label}
          </button>
        ))}
      </div>

      {/* 탭 콘텐츠 조건부 렌더링 */}
      {tab === "summary" && <TabSummary />}
      {tab === "detail"  && <TabDetail />}
      {tab === "matrix"  && <TabMatrix />}
      {tab === "isms"    && <TabISMS />}
    </div>
  );
}

// 보고서 탭1: 총평
//   — 종합 점수 + AI 총평 + 즉시 조치 치명 항목 목록
function TabSummary() {
  // SVG 원형 차트용 계산값
  const radius = 36;                              // 원형 반지름
  const circumference = 2 * Math.PI * radius;     // 원 둘레
  const filled = circumference * (58 / 100);      // 58점에 해당하는 둘레 비율
  const offset = circumference * 0.25;            // 시작 위치를 12시 방향으로 이동 (-90도)

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
      {/* 종합 보안 점수 카드 */}
      <div
        style={{
          background: "var(--color-background-primary)",
          border: "0.5px solid var(--color-border-tertiary)",
          borderRadius: "var(--border-radius-lg)",
          padding: "18px",
          display: "flex",
          gap: "16px",
          alignItems: "center",
        }}
      >
        {/* SVG 도넛 형태 점수 게이지 */}
        <svg width="86" height="86" viewBox="0 0 86 86" style={{ flexShrink: 0 }}>
          {/* 배경 원 */}
          <circle cx="43" cy="43" r={radius} fill="none" stroke="#FCEBEB" strokeWidth="8" />
          {/* 점수 게이지 원 */}
          <circle
            cx="43" cy="43" r={radius}
            fill="none" stroke="#E24B4A" strokeWidth="8"
            strokeDasharray={`${filled} ${circumference - filled}`}
            strokeDashoffset={offset}
            strokeLinecap="round"
            transform="rotate(-90 43 43)"
          />
          {/* 점수 텍스트 */}
          <text x="43" y="46" textAnchor="middle" style={{ fontSize: "19px", fontWeight: 500, fill: "#E24B4A" }}>58</text>
          <text x="43" y="57" textAnchor="middle" style={{ fontSize: "9px", fill: "#888" }}>/ 100</text>
        </svg>

        {/* 오른쪽 등급 및 심각도 요약 */}
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 500, fontSize: "15px", marginBottom: "4px" }}>
            보안 등급:{" "}
            <span style={{ color: "#E24B4A" }}>위험 (D)</span>
          </div>
          <div style={{ fontSize: "11px", color: "var(--color-text-secondary)", lineHeight: "1.6", marginBottom: "10px" }}>
            전체 20개 항목 중 16개에서 취약점 발견. 치명 3건에 대한 즉각적인 조치가 필요합니다.
          </div>
          {/* 심각도별 카운트 뱃지 행 */}
          <div style={{ display: "flex", gap: "6px" }}>
            {[["치명", 3, "#FCEBEB", "#A32D2D"], ["높음", 5, "#FAEEDA", "#854F0B"], ["보통", 8, "#E6F1FB", "#185FA5"], ["낮음", 4, "#EAF3DE", "#3B6D11"]].map(
              ([l, v, bg, c]: [string, number, string, string]) => (
                <div key={l} style={{ padding: "4px 10px", borderRadius: "var(--border-radius-md)", background: bg, textAlign: "center" }}>
                  <div style={{ fontWeight: 500, color: c, fontSize: "14px" }}>{v}</div>
                  <div style={{ fontSize: "9px", color: c }}>{l}</div>
                </div>
              )
            )}
          </div>
        </div>
      </div>

      {/* AI 종합 총평 카드 */}
      <div
        style={{
          background: "var(--color-background-primary)",
          border: "0.5px solid var(--color-border-tertiary)",
          borderRadius: "var(--border-radius-lg)",
          padding: "14px 16px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "6px", fontWeight: 500, marginBottom: "10px", fontSize: "13px" }}>
          <Shield size={13} style={{ color: "var(--color-text-info)" }} /> AI 종합 분석 총평
        </div>
        <div style={{ fontSize: "12px", color: "var(--color-text-secondary)", lineHeight: "1.8" }}>
          본 시스템은 계정 관리 및 네트워크 접근 통제 영역에서 치명적 수준의 취약점이 다수 확인되었습니다.
          특히 SSH root 로그인 허용 및 패스워드 복잡성 미설정은 외부 공격자의 시스템 장악으로 이어질 수 있어
          최우선 조치가 필요합니다. 불필요 서비스(telnet·ftp) 활성화로 인한 인증 정보 평문 전송 위험도 확인되었으며,
          감사 로그 체계가 미흡하여 침해사고 발생 시 사후 추적이 어려운 상태입니다.
        </div>
      </div>

      {/* 치명 항목 즉시 조치 목록 */}
      <div
        style={{
          background: "var(--color-background-primary)",
          border: "0.5px solid var(--color-border-tertiary)",
          borderRadius: "var(--border-radius-lg)",
          padding: "14px 16px",
        }}
      >
        <div style={{ fontWeight: 500, marginBottom: "10px", fontSize: "13px" }}>즉시 조치 필요 — 치명 항목</div>
        {VULNS.filter((v) => v.severity === "CRITICAL").map((v) => (
          <div
            key={v.id}
            style={{
              display: "flex",
              gap: "10px",
              padding: "8px 0",
              borderTop: "0.5px solid var(--color-border-tertiary)",
              alignItems: "flex-start",
            }}
          >
            <AlertCircle size={13} style={{ color: "#E24B4A", flexShrink: 0, marginTop: "2px" }} />
            <div>
              <div style={{ fontSize: "12px", fontWeight: 500 }}>{v.item}</div>
              <div style={{ fontSize: "10px", color: "var(--color-text-tertiary)", marginTop: "2px", fontFamily: "var(--font-mono)" }}>
                {v.id} · ISMS-P {v.isms} · {v.fix}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// 보고서 탭2: 상세 분석 — 심각도 필터 + 취약점 목록 테이블
function TabDetail() {
  const [filter, setFilter] = useState("ALL"); // 심각도 필터 상태
  // 선택된 필터에 따라 취약점 목록 필터링
  const filtered = filter === "ALL" ? VULNS : VULNS.filter((v) => v.severity === filter);

  return (
    <div
      style={{
        background: "var(--color-background-primary)",
        border: "0.5px solid var(--color-border-tertiary)",
        borderRadius: "var(--border-radius-lg)",
        padding: "14px 16px",
      }}
    >
      {/* 심각도 필터 버튼 그룹 */}
      <div style={{ display: "flex", gap: "5px", marginBottom: "12px", flexWrap: "wrap" }}>
        {["ALL", "CRITICAL", "HIGH", "MEDIUM", "LOW"].map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            style={{
              padding: "3px 10px",
              border: `0.5px solid ${filter === s ? "var(--color-border-info)" : "var(--color-border-tertiary)"}`,
              borderRadius: "20px",
              background: filter === s ? "var(--color-background-info)" : "transparent",
              color: filter === s ? "var(--color-text-info)" : "var(--color-text-secondary)",
              cursor: "pointer",
              fontSize: "11px",
              fontWeight: filter === s ? 500 : 400,
            }}
          >
            {s === "ALL" ? `전체 (${VULNS.length})` : `${SEV[s]?.label} (${VULNS.filter((v) => v.severity === s).length})`}
          </button>
        ))}
      </div>

      {/* 취약점 목록 */}
      {filtered.map((v) => {
        const s = SEV[v.severity]; // 심각도 색상 정보 추출
        return (
          <div
            key={v.id}
            style={{
              display: "flex",
              gap: "10px",
              padding: "9px 0",
              borderTop: "0.5px solid var(--color-border-tertiary)",
              alignItems: "flex-start",
            }}
          >
            {/* 심각도 레이블 뱃지 */}
            <span
              style={{
                flexShrink: 0,
                padding: "2px 6px",
                borderRadius: "3px",
                background: s.light,
                color: s.color,
                fontSize: "9px",
                fontWeight: 500,
                minWidth: "28px",
                textAlign: "center",
                marginTop: "2px",
              }}
            >
              {s.label}
            </span>
            {/* 취약점 상세 정보 */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: "12px", fontWeight: 500, marginBottom: "2px" }}>{v.item}</div>
              <div style={{ display: "flex", gap: "6px", fontSize: "10px", color: "var(--color-text-secondary)", flexWrap: "wrap" }}>
                <span style={{ fontFamily: "var(--font-mono)" }}>{v.id}</span>
                <span>·</span>
                <span>{v.category}</span>
                <span>·</span>
                <span>ISMS-P {v.isms}</span>
                {/* 조치 상태 뱃지 */}
                <span
                  style={{
                    padding: "0 5px",
                    borderRadius: "3px",
                    background: v.status === "조치완료" ? "#EAF3DE" : "#FCEBEB",
                    color: v.status === "조치완료" ? "#3B6D11" : "#A32D2D",
                  }}
                >
                  {v.status}
                </span>
              </div>
              {/* 조치 방법 */}
              <div style={{ fontSize: "10px", color: "var(--color-text-tertiary)", fontFamily: "var(--font-mono)", marginTop: "2px" }}>
                → {v.fix}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// 보고서 탭3: 취약점 매트릭스 + 차트
//   — 카테고리별 누적 바 차트 + 심각도 분포 도넛 차트
function TabMatrix() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
      {/* 카테고리별 취약점 누적 바 차트 */}
      <div
        style={{
          background: "var(--color-background-primary)",
          border: "0.5px solid var(--color-border-tertiary)",
          borderRadius: "var(--border-radius-lg)",
          padding: "14px 16px",
        }}
      >
        <div style={{ fontWeight: 500, marginBottom: "10px", fontSize: "13px" }}>카테고리별 취약점 분포</div>
        {/* 범례 */}
        <div style={{ display: "flex", gap: "10px", marginBottom: "8px", flexWrap: "wrap" }}>
          {[["치명", "#E24B4A"], ["높음", "#EF9F27"], ["보통", "#378ADD"], ["낮음", "#639922"]].map(([l, c]) => (
            <span key={l} style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "11px", color: "var(--color-text-secondary)" }}>
              <span style={{ width: "9px", height: "9px", borderRadius: "2px", background: c, display: "inline-block" }} />
              {l}
            </span>
          ))}
        </div>
        {/* recharts 누적 바 차트 */}
        <div style={{ width: "100%", height: "180px" }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={CAT_DATA} margin={{ top: 4, right: 8, left: -24, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ fontSize: "12px" }} />
              {/* 누적 Bar: stackId 동일 시 같은 스택으로 쌓임 */}
              <Bar dataKey="CRITICAL" stackId="a" fill="#E24B4A" name="치명" />
              <Bar dataKey="HIGH"     stackId="a" fill="#EF9F27" name="높음" />
              <Bar dataKey="MEDIUM"   stackId="a" fill="#378ADD" name="보통" />
              <Bar dataKey="LOW"      stackId="a" fill="#639922" name="낮음" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 심각도 분포 도넛 차트 */}
      <div
        style={{
          background: "var(--color-background-primary)",
          border: "0.5px solid var(--color-border-tertiary)",
          borderRadius: "var(--border-radius-lg)",
          padding: "14px 16px",
          display: "flex",
          gap: "16px",
          alignItems: "center",
        }}
      >
        {/* 도넛 차트 */}
        <div style={{ width: "140px", height: "140px", flexShrink: 0 }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={SEV_DATA}
                cx="50%" cy="50%"
                innerRadius={38} outerRadius={62}
                dataKey="value"
                paddingAngle={2}
              >
                {SEV_DATA.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ fontSize: "11px" }} formatter={(v, n) => [`${v}건`, n]} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* 범례 + 수평 게이지 바 */}
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 500, marginBottom: "10px", fontSize: "13px" }}>심각도별 분포 (총 20건)</div>
          {SEV_DATA.map((d) => (
            <div key={d.name} style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
              <span style={{ width: "10px", height: "10px", borderRadius: "50%", background: d.color, flexShrink: 0 }} />
              <span style={{ fontSize: "11px", minWidth: "32px" }}>{d.name}</span>
              {/* 상대적 길이를 나타내는 게이지 바 */}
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

// 보고서 탭4: ISMS-P 통제항목 매핑
//   — 통제항목별 준수율 진행 바 + 전체 준수율 합산
function TabISMS() {
  return (
    <div
      style={{
        background: "var(--color-background-primary)",
        border: "0.5px solid var(--color-border-tertiary)",
        borderRadius: "var(--border-radius-lg)",
        padding: "14px 16px",
      }}
    >
      <div style={{ fontWeight: 500, marginBottom: "4px", fontSize: "13px" }}>ISMS-P 통제항목 준수 현황</div>
      <div style={{ fontSize: "11px", color: "var(--color-text-secondary)", marginBottom: "14px" }}>
        진단 결과 자동 매핑 · 총 8개 통제항목
      </div>

      {/* 통제항목 목록 */}
      {ISMS_DATA.map((r) => {
        const rate = Math.round((r.pass / r.total) * 100); // 준수율 계산 (소수점 제거)
        // 준수율에 따른 색상: 100%=초록, 50%이상=주황, 미만=빨강
        const barColor = rate === 100 ? "#639922" : rate >= 50 ? "#EF9F27" : "#E24B4A";

        return (
          <div
            key={r.control}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              padding: "8px 0",
              borderTop: "0.5px solid var(--color-border-tertiary)",
            }}
          >
            {/* 통제항목 번호 */}
            <div
              style={{
                minWidth: "42px",
                fontFamily: "var(--font-mono)",
                fontSize: "11px",
                fontWeight: 500,
                color: "var(--color-text-info)",
              }}
            >
              {r.control}
            </div>

            {/* 통제항목 제목 + 준수율 바 */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: "12px", marginBottom: "4px" }}>{r.title}</div>
              {/* 준수율 프로그레스 바 */}
              <div style={{ height: "4px", background: "var(--color-background-secondary)", borderRadius: "2px", overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${rate}%`, background: barColor, borderRadius: "2px" }} />
              </div>
            </div>

            {/* 준수율 + 통과/전체 수 */}
            <div style={{ minWidth: "64px", textAlign: "right", fontSize: "12px" }}>
              <span style={{ color: barColor, fontWeight: 500 }}>{rate}%</span>
              <span style={{ color: "var(--color-text-tertiary)", marginLeft: "4px" }}>
                {r.pass}/{r.total}
              </span>
            </div>
          </div>
        );
      })}

      {/* 전체 준수율 합산 행 */}
      <div
        style={{
          marginTop: "12px",
          padding: "10px 12px",
          background: "var(--color-background-secondary)",
          borderRadius: "var(--border-radius-md)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <span style={{ fontWeight: 500, fontSize: "13px" }}>전체 ISMS-P 준수율</span>
        <div>
          {/* 전체 준수율 62% = (9/26) × 100 계산값 */}
          <span style={{ fontWeight: 500, fontSize: "18px", color: "#EF9F27" }}>62%</span>
          <span style={{ fontSize: "11px", color: "var(--color-text-tertiary)", marginLeft: "6px" }}>9/26 통과</span>
        </div>
      </div>
    </div>
  );
}
