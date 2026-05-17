'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Shield, Server, AlertTriangle, CheckCircle, FileText, ArrowRight, Lock, Play,
  Terminal, Cpu, HardDrive, Network, RefreshCw, Brain, Download, FileSpreadsheet,
  BarChart3, ClipboardList, Activity, TrendingUp, Eye, BookOpen,
} from 'lucide-react';
import { executeFullDemoAnalysis, generateOperationStatementDraft } from '@/lib/demo-engine';
import { MOCK_OPERATION_STATEMENTS, MOCK_REPORT_SUMMARY } from '@/lib/demo-mock-data';

const sampleFindings = [
  { id: '1', title: 'root 계정 SSH 원격 접속 허용', severity: 'CRITICAL', ismsControl: 'A.9.4.3', isoControl: 'A.9.4.3', description: 'SSH 설정에서 root 계정의 원격 접속이 허용되어 있습니다.', remediation: 'SSH 설정 파일(/etc/ssh/sshd_config)에서 "PermitRootLogin no"로 변경 후 sshd 재시작' },
  { id: '2', title: '비밀번호 최소 길이 미충족', severity: 'HIGH', ismsControl: 'A.9.4.3', isoControl: 'A.9.4.1', description: '시스템 비밀번호 정책이 강화되어 있지 않습니다.', remediation: '/etc/login.defs에서 PASS_MIN_LEN을 8 이상으로 설정' },
  { id: '3', title: '불필요한 서비스 실행', severity: 'MEDIUM', ismsControl: 'A.9.2.1', isoControl: 'A.9.2.3', description: '불필요한 네트워크 서비스가 실행 중입니다.', remediation: '불필요한 서비스 종료 및 시작 시 자동 실행 제거' },
  { id: '4', title: '파일 권한 설정 부적절', severity: 'MEDIUM', ismsControl: 'A.9.4.1', isoControl: 'A.12.6.1', description: '중요 파일의 권한이 적절하게 설정되지 않았습니다.', remediation: 'chmod 명령으로 적절한 권한 설정 (예: chmod 640 /etc/shadow)' },
  { id: '5', title: '로그인 실패 횟수 미설정', severity: 'MEDIUM', ismsControl: 'A.9.4.2', isoControl: 'A.9.4.2', description: '계정 잠금 정책이 설정되어 있지 않습니다.', remediation: '/etc/pam.d/system-auth에 "deny=5" 설정 추가' },
  { id: '6', title: '패스워드 만기 정책 미설정', severity: 'LOW', ismsControl: 'A.9.4.3', isoControl: 'A.9.4.3', description: '패스워드 만기 주기가 설정되어 있지 않습니다.', remediation: '/etc/login.defs에서 PASS_MAX_DAYS 설정' },
];

const scanSteps = [
  { icon: Terminal, label: 'SSH 연결 설정 중...' },
  { icon: Cpu, label: '시스템 정보 수집 중...' },
  { icon: HardDrive, label: '파일 시스템 권한 검사 중...' },
  { icon: Network, label: '네트워크 서비스 스캔 중...' },
  { icon: Shield, label: '보안 정책 분석 중...' },
  { icon: Server, label: 'ISMS-P 매핑 수행 중...' },
];

type DemoMode = 'idle' | 'scanning' | 'gap-analysis' | 'operation-statement' | 'report';

export default function DemoPage() {
  const [demoMode, setDemoMode] = useState<DemoMode>('idle');
  const [currentStep, setCurrentStep] = useState(0);
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [statementDraft, setStatementDraft] = useState('');
  const [scope, setScope] = useState('전사 정보보호 관리체계');
  const [selectedControls, setSelectedControls] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<'summary' | 'compliance' | 'risk' | 'action'>('summary');
  const [downloading, setDownloading] = useState(false);

  const startScanning = () => {
    setDemoMode('scanning');
    setCurrentStep(0);
    let step = 0;
    const runStep = () => {
      if (step < scanSteps.length) {
        setCurrentStep(step);
        setTimeout(() => { step++; runStep(); }, 1200);
      } else {
        runFullAnalysis();
      }
    };
    setTimeout(runStep, 500);
  };

  const runFullAnalysis = () => {
    const result = executeFullDemoAnalysis();
    setAnalysisResult(result);
    setDemoMode('gap-analysis');
    setActiveTab('summary');
  };

  const generateStatement = () => {
    const draft = generateOperationStatementDraft(scope, selectedControls);
    setStatementDraft(draft);
    setDemoMode('operation-statement');
  };

  const resetDemo = () => {
    setDemoMode('idle');
    setCurrentStep(0);
    setAnalysisResult(null);
    setStatementDraft('');
    setActiveTab('summary');
  };

  const handleDownload = async (type: string) => {
    setDownloading(true);
    try {
      const res = await fetch(`/api/report/download?type=${type}&year=2026&company=CERTLAB+AI+Demo`);
      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = res.headers.get('Content-Disposition')?.split('filename="')[1]?.replace('"', '') || `report.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }
    } catch (e) {
      console.error('Download error:', e);
    } finally {
      setDownloading(false);
    }
  };

  const toggleControl = (item: string) => {
    setSelectedControls(prev =>
      prev.includes(item) ? prev.filter(c => c !== item) : [...prev, item]
    );
  };

  const IconComponent = scanSteps[currentStep]?.icon;

  // Scanning state
  if (demoMode === 'scanning') {
    return (
      <div className="min-h-screen bg-slate-950">
        <header className="sticky top-0 z-50 border-b border-slate-800 bg-slate-950/80 backdrop-blur-md">
          <div className="container mx-auto flex h-16 items-center justify-between px-4">
            <Link href="/" className="flex items-center gap-2">
              <Shield className="h-8 w-8 text-cyan-500" />
              <span className="text-xl font-bold text-white">CERTLAB AI Inc.</span>
            </Link>
            <button onClick={resetDemo} className="text-slate-300 hover:text-white">취소</button>
          </div>
        </header>
        <main className="container mx-auto px-4 py-12">
          <div className="max-w-2xl mx-auto">
            <div className="text-center mb-8">
              <h1 className="text-2xl font-bold text-white mb-2">서버 보안 진단 시뮬레이션</h1>
              <p className="text-slate-400">실제 진단 과정을 보여주는 데모입니다</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-8">
              <div className="flex flex-col items-center justify-center py-12">
                <div className="relative mb-8">
                  <div className="h-24 w-24 rounded-full border-4 border-cyan-500/30 border-t-cyan-500 animate-spin"></div>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Server className="h-10 w-10 text-cyan-400" />
                  </div>
                </div>
                <div className="text-center">
                  <div className="flex items-center justify-center gap-3 mb-4">
                    {IconComponent && <IconComponent className="h-5 w-5 text-cyan-400 animate-pulse" />}
                    <span className="text-lg font-medium text-white">{scanSteps[currentStep]?.label}</span>
                  </div>
                  <p className="text-sm text-slate-500">{currentStep + 1} / {scanSteps.length} 단계 진행중</p>
                </div>
                <div className="mt-8 w-full max-w-md">
                  <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-cyan-500 to-cyan-400 transition-all" style={{ width: `${((currentStep + 1) / scanSteps.length) * 100}%` }}></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Gap Analysis Result
  if (demoMode === 'gap-analysis' && analysisResult) {
    const { summary, step2, step3, step4, aiAnalysis } = analysisResult;
    const complianceMatrix = step2.data.complianceMatrix;
    const riskAssessments = step3.data.assessments;
    const actionItems = step4.data.actionItems;

    return (
      <div className="min-h-screen bg-slate-950">
        <header className="sticky top-0 z-50 border-b border-slate-800 bg-slate-950/80 backdrop-blur-md">
          <div className="container mx-auto flex h-16 items-center justify-between px-4">
            <Link href="/" className="flex items-center gap-2">
              <Shield className="h-8 w-8 text-cyan-500" />
              <span className="text-xl font-bold text-white">CERTLAB AI Inc.</span>
            </Link>
            <div className="flex items-center gap-4">
              <button onClick={() => handleDownload('gap-analysis')} disabled={downloading} className="flex items-center gap-2 text-slate-300 hover:text-cyan-400 disabled:opacity-50">
                <Download className="h-4 w-4" />{downloading ? '생성 중...' : 'PDF 다운로드'}
              </button>
              <button onClick={resetDemo} className="text-slate-300 hover:text-white">다시 하기</button>
            </div>
          </div>
        </header>
        <main className="container mx-auto px-4 py-8">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-white">ISMS-P Gap Analysis Report</h1>
            <p className="text-slate-400 mt-1">[모의 데이터] Step 1~4 엔진 분석 완료</p>
          </div>

          <div className="mb-6 flex gap-2 border-b border-slate-800">
            {[
              { key: 'summary', label: '종합 요약', icon: BarChart3 },
              { key: 'compliance', label: '준수 현황', icon: ClipboardList },
              { key: 'risk', label: '위험 평가', icon: AlertTriangle },
              { key: 'action', label: '개선 계획', icon: TrendingUp },
            ].map(tab => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as any)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab.key
                    ? 'border-cyan-500 text-cyan-400'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                <tab.icon className="h-4 w-4" />{tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'summary' && (
            <div className="space-y-6">
              <div className="grid gap-4 md:grid-cols-4">
                <div className="rounded-xl border border-green-900/50 bg-green-950/20 p-4">
                  <div className="flex items-center gap-2 text-green-400 mb-2"><CheckCircle className="h-5 w-5" /><span className="text-sm font-medium">Compliant</span></div>
                  <p className="text-2xl font-bold text-green-400">{summary.compliantCount}</p>
                </div>
                <div className="rounded-xl border border-yellow-900/50 bg-yellow-950/20 p-4">
                  <div className="flex items-center gap-2 text-yellow-400 mb-2"><AlertTriangle className="h-5 w-5" /><span className="text-sm font-medium">Partial</span></div>
                  <p className="text-2xl font-bold text-yellow-400">{summary.partialCount}</p>
                </div>
                <div className="rounded-xl border border-red-900/50 bg-red-950/20 p-4">
                  <div className="flex items-center gap-2 text-red-400 mb-2"><AlertTriangle className="h-5 w-5" /><span className="text-sm font-medium">Non-Compliant</span></div>
                  <p className="text-2xl font-bold text-red-400">{summary.nonCompliantCount}</p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
                  <div className="flex items-center gap-2 text-slate-400 mb-2"><Shield className="h-5 w-5" /><span className="text-sm font-medium">이행율</span></div>
                  <p className="text-2xl font-bold text-cyan-400">{summary.implementationRate}%</p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
                <h2 className="text-lg font-semibold text-white mb-4">AI 분석 결과</h2>
                <div className="rounded-lg bg-slate-800/50 p-4">
                  <pre className="text-sm text-slate-300 whitespace-pre-wrap font-sans">{aiAnalysis}</pre>
                </div>
              </div>

              <div className="rounded-xl border border-purple-900/50 bg-purple-950/20 p-6">
                <div className="flex items-center gap-2 text-purple-400 mb-2"><Brain className="h-5 w-5" /><span className="text-sm font-medium">위험 분포</span></div>
                <div className="grid grid-cols-4 gap-4 mt-4">
                  <div><p className="text-xs text-slate-400">CRITICAL</p><p className="text-xl font-bold text-red-400">{summary.criticalGaps}</p></div>
                  <div><p className="text-xs text-slate-400">HIGH</p><p className="text-xl font-bold text-orange-400">{summary.highGaps}</p></div>
                  <div><p className="text-xs text-slate-400">MEDIUM</p><p className="text-xl font-bold text-yellow-400">{summary.mediumGaps}</p></div>
                  <div><p className="text-xs text-slate-400">LOW</p><p className="text-xl font-bold text-green-400">{summary.lowGaps}</p></div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'compliance' && (
            <div className="space-y-4">
              {complianceMatrix.map((item: any, idx: number) => (
                <div key={idx} className="rounded-lg border border-slate-700 bg-slate-800/30 p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      item.assessment === 'Compliant' ? 'bg-green-900/50 text-green-400' :
                      item.assessment === 'Partial' ? 'bg-yellow-900/50 text-yellow-400' :
                      item.assessment === 'Non-Compliant' ? 'bg-red-900/50 text-red-400' :
                      'bg-slate-700 text-slate-400'
                    }`}>{item.assessment}</span>
                    <h3 className="font-medium text-white">{item.item} - {item.detail}</h3>
                  </div>
                  <p className="text-sm text-slate-400 mb-3">{item.description}</p>
                  <div className="text-xs text-slate-500">
                    <span className="text-cyan-400">운영여부:</span> {item.currentStatus}
                    {item.operationDetail && <><br /><span className="text-cyan-400">운영현황:</span> {item.operationDetail}</>}
                    {item.nonSelectReason && <><br /><span className="text-red-400">미선택 사유:</span> {item.nonSelectReason}</>}
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'risk' && (
            <div className="space-y-4">
              {riskAssessments.map((risk: any, idx: number) => (
                <div key={idx} className="rounded-lg border border-slate-700 bg-slate-800/30 p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      risk.category === 'CRITICAL' ? 'bg-red-900/50 text-red-400' :
                      risk.category === 'HIGH' ? 'bg-orange-900/50 text-orange-400' :
                      risk.category === 'MEDIUM' ? 'bg-yellow-900/50 text-yellow-400' :
                      'bg-green-900/50 text-green-400'
                    }`}>{risk.category}</span>
                    <span className="text-xs text-slate-500">{risk.gapId}</span>
                    <span className="text-xs font-bold text-cyan-400">Risk: {risk.riskScore}</span>
                  </div>
                  <h3 className="font-medium text-white mb-2">{risk.controlItem}</h3>
                  <p className="text-sm text-slate-400 mb-3">{risk.requirement}</p>
                  <div className="flex gap-4 text-xs text-slate-500">
                    <span><span className="text-cyan-400">발생가능성:</span> {risk.likelihood}</span>
                    <span><span className="text-cyan-400">영향도:</span> {risk.impact}</span>
                  </div>
                  {risk.notes && <p className="text-xs text-yellow-400 mt-2">비고: {risk.notes}</p>}
                </div>
              ))}
            </div>
          )}

          {activeTab === 'action' && (
            <div className="space-y-4">
              {actionItems.map((action: any, idx: number) => (
                <div key={idx} className="rounded-lg border border-slate-700 bg-slate-800/30 p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      action.riskCategory === 'CRITICAL' ? 'bg-red-900/50 text-red-400' :
                      action.riskCategory === 'HIGH' ? 'bg-orange-900/50 text-orange-400' :
                      'bg-yellow-900/50 text-yellow-400'
                    }`}>{action.riskCategory}</span>
                    <span className="text-xs text-slate-500">우선순위 {action.priority}</span>
                  </div>
                  <h3 className="font-medium text-white mb-2">{action.title}</h3>
                  <p className="text-sm text-slate-400 mb-3">{action.description}</p>
                  <div className="flex gap-4 text-xs text-slate-500">
                    <span><span className="text-cyan-400">담당:</span> {action.assignedTo}</span>
                    <span><span className="text-cyan-400">기한:</span> {action.dueDate}</span>
                    <span><span className="text-cyan-400">유형:</span> {action.type}</span>
                  </div>
                  {action.evidenceRequired.length > 0 && (
                    <div className="mt-3 rounded bg-slate-800/50 p-3">
                      <p className="text-xs text-cyan-400 font-medium mb-1">필요 증적자료</p>
                      {action.evidenceRequired.map((ev: string, eIdx: number) => (
                        <p key={eIdx} className="text-xs text-slate-400">• {ev}</p>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="mt-8 flex justify-center gap-4">
            <button onClick={() => handleDownload('full')} disabled={downloading} className="flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white px-6 py-3 rounded-lg font-medium disabled:opacity-50">
              <Download className="h-5 w-5" />{downloading ? '생성 중...' : '전체 보고서 PDF 다운로드'}
            </button>
            <button onClick={() => { setDemoMode('operation-statement'); setTimeout(generateStatement, 100); }} className="flex items-center gap-2 border border-slate-700 hover:border-cyan-500 text-slate-300 px-6 py-3 rounded-lg font-medium">
              <FileSpreadsheet className="h-5 w-5" />운영명세서 보기
            </button>
          </div>
        </main>
      </div>
    );
  }

  // Operation Statement
  if (demoMode === 'operation-statement') {
    return (
      <div className="min-h-screen bg-slate-950">
        <header className="sticky top-0 z-50 border-b border-slate-800 bg-slate-950/80 backdrop-blur-md">
          <div className="container mx-auto flex h-16 items-center justify-between px-4">
            <Link href="/" className="flex items-center gap-2">
              <Shield className="h-8 w-8 text-cyan-500" />
              <span className="text-xl font-bold text-white">CERTLAB AI Inc.</span>
            </Link>
            <div className="flex items-center gap-4">
              <button onClick={() => handleDownload('operation-statement')} disabled={downloading} className="flex items-center gap-2 text-slate-300 hover:text-cyan-400 disabled:opacity-50">
                <Download className="h-4 w-4" />{downloading ? '생성 중...' : 'PDF 다운로드'}
              </button>
              <button onClick={resetDemo} className="text-slate-300 hover:text-white">처음으로</button>
            </div>
          </div>
        </header>
        <main className="container mx-auto px-4 py-8">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-white">운영명세서 초안 생성</h1>
            <p className="text-slate-400 mt-1">[모의 데이터] Scope와 통제 항목을 기반으로 자동 생성</p>
          </div>

          {!statementDraft ? (
            <div className="space-y-6">
              <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
                <h2 className="text-lg font-semibold text-white mb-4">점검 범위 설정</h2>
                <input
                  type="text"
                  value={scope}
                  onChange={(e) => setScope(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white focus:border-cyan-500 focus:outline-none"
                  placeholder="점검 범위를 입력하세요..."
                />
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-white">통제 항목 선택 (미선택 시 전체)</h2>
                  <button onClick={() => setSelectedControls([])} className="text-xs text-cyan-400 hover:text-cyan-300">전체 선택 해제</button>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  {MOCK_OPERATION_STATEMENTS.map((s, idx) => (
                    <label key={idx} className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                      selectedControls.includes(s.item) ? 'border-cyan-500 bg-cyan-900/20' : 'border-slate-700 bg-slate-800/30 hover:border-slate-600'
                    }`}>
                      <input
                        type="checkbox"
                        checked={selectedControls.includes(s.item)}
                        onChange={() => toggleControl(s.item)}
                        className="mt-1 rounded border-slate-600 bg-slate-800 text-cyan-600"
                      />
                      <div>
                        <p className="text-sm font-medium text-white">{s.item} - {s.detail}</p>
                        <p className="text-xs text-slate-400 mt-1">{s.description.substring(0, 50)}...</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex justify-center">
                <button onClick={generateStatement} className="flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white px-8 py-3 rounded-lg font-medium">
                  <FileSpreadsheet className="h-5 w-5" />운영명세서 초안 생성
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-lg font-semibold text-white">생성된 운영명세서</h2>
                    <p className="text-sm text-slate-400">점검 범위: {scope}</p>
                  </div>
                  <button onClick={generateStatement} className="flex items-center gap-2 text-cyan-400 hover:text-cyan-300">
                    <RefreshCw className="h-4 w-4" />재생성
                  </button>
                </div>
                <div className="rounded-lg bg-slate-800/50 p-4 max-h-[600px] overflow-y-auto">
                  <pre className="text-sm text-slate-300 whitespace-pre-wrap font-sans">{statementDraft}</pre>
                </div>
              </div>

              <div className="flex justify-center gap-4">
                <button onClick={() => handleDownload('operation-statement')} disabled={downloading} className="flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white px-6 py-3 rounded-lg font-medium disabled:opacity-50">
                  <Download className="h-5 w-5" />{downloading ? '생성 중...' : 'PDF 다운로드'}
                </button>
                <button onClick={resetDemo} className="flex items-center gap-2 border border-slate-700 hover:border-cyan-500 text-slate-300 px-6 py-3 rounded-lg font-medium">
                  처음으로
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    );
  }

  // Idle state
  return (
    <div className="min-h-screen bg-slate-950">
      <header className="sticky top-0 z-50 border-b border-slate-800 bg-slate-950/80 backdrop-blur-md">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2">
            <Shield className="h-8 w-8 text-cyan-500" />
            <span className="text-xl font-bold text-white">{process.env.NEXT_PUBLIC_BRAND_NAME || 'CERTLAB AI'}</span>
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/login" className="text-slate-300 hover:text-white">로그인</Link>
            <Link href="/register" className="bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-lg font-medium">회원가입</Link>
          </div>
        </div>
      </header>
      <main className="container mx-auto px-4 py-12">
        <div className="mb-8 rounded-xl border border-cyan-900/50 bg-cyan-950/20 p-6">
          <div className="flex flex-col sm:flex-row items-start gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-cyan-900/30">
              <FileText className="h-5 w-5 text-cyan-400" />
            </div>
            <div className="flex-1">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-white">데모 체험</h2>
                  <p className="mt-1 text-sm text-slate-400">아래 기능을 통해 완성된 서비스를 경험해보세요.</p>
                </div>
                <button onClick={startScanning} className="flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-lg font-medium shrink-0">
                  <Play className="h-4 w-4" />전체 분석 시작
                </button>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <span className="rounded-full bg-green-900/50 px-3 py-1 text-xs font-medium text-green-400">운영명세서 자동 생성</span>
                <span className="rounded-full bg-green-900/50 px-3 py-1 text-xs font-medium text-green-400">갭분석 엔진 (Step 1~4)</span>
                <span className="rounded-full bg-green-900/50 px-3 py-1 text-xs font-medium text-green-400">PDF 보고서 다운로드</span>
                <span className="rounded-full bg-green-900/50 px-3 py-1 text-xs font-medium text-green-400">RBAC 보안 관리</span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-3 mb-8">
          <button onClick={startScanning} className="rounded-xl border border-slate-800 bg-slate-900/50 p-6 text-left hover:border-cyan-500 transition-colors group">
            <Brain className="h-8 w-8 text-cyan-400 mb-4 group-hover:scale-110 transition-transform" />
            <h3 className="text-lg font-semibold text-white mb-2">갭분석 엔진</h3>
            <p className="text-sm text-slate-400">ISMS-P 114개 통제항목 대비 자동 진단 (Step 1~4)</p>
          </button>
          <button onClick={() => { setDemoMode('operation-statement'); setTimeout(generateStatement, 100); }} className="rounded-xl border border-slate-800 bg-slate-900/50 p-6 text-left hover:border-cyan-500 transition-colors group">
            <FileSpreadsheet className="h-8 w-8 text-cyan-400 mb-4 group-hover:scale-110 transition-transform" />
            <h3 className="text-lg font-semibold text-white mb-2">운영명세서</h3>
            <p className="text-sm text-slate-400">Scope 기반 템플릿 자동 생성 및 PDF 다운로드</p>
          </button>
          <button onClick={() => handleDownload('full')} className="rounded-xl border border-slate-800 bg-slate-900/50 p-6 text-left hover:border-cyan-500 transition-colors group">
            <Download className="h-8 w-8 text-cyan-400 mb-4 group-hover:scale-110 transition-transform" />
            <h3 className="text-lg font-semibold text-white mb-2">보고서 다운로드</h3>
            <p className="text-sm text-slate-400">분석 결과를 통합한 최종 보고서 PDF一键 생성</p>
          </button>
        </div>

        <div className="mb-8 grid gap-4 md:grid-cols-4">
          <div className="rounded-xl border border-red-900/50 bg-red-950/20 p-4">
            <div className="flex items-center gap-2 text-red-400 mb-2"><AlertTriangle className="h-5 w-5" /><span className="text-sm font-medium">CRITICAL</span></div>
            <p className="text-2xl font-bold text-red-400">1</p>
            <p className="text-xs text-slate-500 mt-1">즉시 조치 필요</p>
          </div>
          <div className="rounded-xl border border-orange-900/50 bg-orange-950/20 p-4">
            <div className="flex items-center gap-2 text-orange-400 mb-2"><Server className="h-5 w-5" /><span className="text-sm font-medium">HIGH</span></div>
            <p className="text-2xl font-bold text-orange-400">1</p>
            <p className="text-xs text-slate-500 mt-1">신속한 조치 필요</p>
          </div>
          <div className="rounded-xl border border-yellow-900/50 bg-yellow-950/20 p-4">
            <div className="flex items-center gap-2 text-yellow-400 mb-2"><Shield className="h-5 w-5" /><span className="text-sm font-medium">MEDIUM</span></div>
            <p className="text-2xl font-bold text-yellow-400">3</p>
            <p className="text-xs text-slate-500 mt-1">계획적인 조치 필요</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
            <div className="flex items-center gap-2 text-slate-400 mb-2"><CheckCircle className="h-5 w-5" /><span className="text-sm font-medium">LOW</span></div>
            <p className="text-2xl font-bold text-slate-400">1</p>
            <p className="text-xs text-slate-500 mt-1">점검 필요</p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
          <div className="mb-4"><h2 className="text-lg font-semibold text-white">ISMS-P 114개 통제항목 기준 샘플 6개 표시</h2></div>
          <div className="space-y-4">
            {sampleFindings.map((f) => (
              <div key={f.id} className="rounded-lg border border-slate-700 bg-slate-800/30 p-4">
                <div className="flex items-center gap-3 mb-3">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${f.severity === 'CRITICAL' ? 'bg-red-900/50 text-red-400' : f.severity === 'HIGH' ? 'bg-orange-900/50 text-orange-400' : f.severity === 'MEDIUM' ? 'bg-yellow-900/50 text-yellow-400' : 'bg-slate-700 text-slate-400'}`}>{f.severity}</span>
                  <h3 className="font-medium text-white">{f.title}</h3>
                </div>
                <p className="text-sm text-slate-400 mb-3">{f.description}</p>
                <div className="flex gap-4 text-xs mb-3 text-slate-500">
                  <span><span className="text-cyan-400">ISMS-P:</span> {f.ismsControl}</span>
                  <span><span className="text-cyan-400">ISO 27001:</span> {f.isoControl}</span>
                </div>
                <div className="rounded bg-slate-800/50 p-3"><p className="text-xs text-slate-400"><span className="text-cyan-400 font-medium">조치 방법:</span> {f.remediation}</p></div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-8 rounded-xl border border-slate-800 bg-slate-900/50 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-white">이제 직접 진단해보세요</h3>
              <p className="mt-1 text-slate-400">무료 플랜으로 월 1회 서버 진단을 경험할 수 있습니다.</p>
            </div>
            <div className="flex gap-3">
              <Link href="/register" className="inline-flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-lg font-medium">무료로 시작<ArrowRight className="h-4 w-4" /></Link>
              <Link href="/login" className="inline-flex items-center gap-2 border border-slate-700 hover:border-cyan-500 text-slate-300 px-4 py-2 rounded-lg font-medium"><Lock className="h-4 w-4" />로그인</Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
