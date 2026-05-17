'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Shield, 
  Server, 
  AlertTriangle, 
  CheckCircle, 
  FileText,
  ArrowRight,
  Lock,
  Play,
  Terminal,
  Cpu,
  HardDrive,
  Network,
  RefreshCw,
  Brain
} from 'lucide-react';

const sampleFindings = [
  {
    id: '1',
    title: 'root 계정 SSH 원격 접속 허용',
    severity: 'CRITICAL',
    ismsControl: 'A.9.4.3',
    isoControl: 'A.9.4.3',
    description: 'SSH 설정에서 root 계정의 원격 접속이 허용되어 있습니다.',
    remediation: 'SSH 설정 파일(/etc/ssh/sshd_config)에서 "PermitRootLogin no"로 변경 후 sshd 재시작',
  },
  {
    id: '2',
    title: '비밀번호 최소 길이 미충족',
    severity: 'HIGH',
    ismsControl: 'A.9.4.3',
    isoControl: 'A.9.4.1',
    description: '시스템 비밀번호 정책이 강화되어 있지 않습니다.',
    remediation: '/etc/login.defs에서 PASS_MIN_LEN을 8 이상으로 설정',
  },
  {
    id: '3',
    title: '불필요한 서비스 실행',
    severity: 'MEDIUM',
    ismsControl: 'A.9.2.1',
    isoControl: 'A.9.2.3',
    description: '불필요한 네트워크 서비스가 실행 중입니다.',
    remediation: '불필요한 서비스 종료 및 시작 시 자동 실행 제거',
  },
  {
    id: '4',
    title: '파일 권한 설정 부적절',
    severity: 'MEDIUM',
    ismsControl: 'A.9.4.1',
    isoControl: 'A.12.6.1',
    description: '중요 파일의 권한이 적절하게 설정되지 않았습니다.',
    remediation: 'chmod 명령으로 적절한 권한 설정 (예: chmod 640 /etc/shadow)',
  },
  {
    id: '5',
    title: '로그인 실패 횟수 미설정',
    severity: 'MEDIUM',
    ismsControl: 'A.9.4.2',
    isoControl: 'A.9.4.2',
    description: '계정 잠금 정책이 설정되어 있지 않습니다.',
    remediation: '/etc/pam.d/system-auth에 "deny=5" 설정 추가',
  },
  {
    id: '6',
    title: '패스워드 만기 정책 미설정',
    severity: 'LOW',
    ismsControl: 'A.9.4.3',
    isoControl: 'A.9.4.3',
    description: '패스워드 만기 주기가 설정되어 있지 않습니다.',
    remediation: '/etc/login.defs에서 PASS_MAX_DAYS 설정',
  },
];

const steps = [
  { icon: Terminal, label: 'SSH 연결 설정 중...' },
  { icon: Cpu, label: '시스템 정보 수집 중...' },
  { icon: HardDrive, label: '파일 시스템 권한 검사 중...' },
  { icon: Network, label: '네트워크 서비스 스캔 중...' },
  { icon: Shield, label: '보안 정책 분석 중...' },
  { icon: Server, label: 'ISMS-P 매핑 수행 중...' },
];

export default function DemoPage() {
  const [simState, setSimState] = useState<'idle' | 'scanning' | 'complete'>('idle');
  const [currentStep, setCurrentStep] = useState(0);

  const startSimulation = () => {
    setSimState('scanning');
    setCurrentStep(0);
    
    let step = 0;
    const runStep = () => {
      if (step < steps.length) {
        setCurrentStep(step);
        setTimeout(() => {
          step++;
          runStep();
        }, 1500);
      } else {
        setSimState('complete');
      }
    };
    setTimeout(runStep, 500);
  };

  const resetSimulation = () => {
    setSimState('idle');
    setCurrentStep(0);
  };

  const IconComponent = steps[currentStep]?.icon;

  if (simState === 'scanning') {
    return (
      <div className="min-h-screen bg-slate-950">
        <header className="sticky top-0 z-50 border-b border-slate-800 bg-slate-950/80 backdrop-blur-md">
          <div className="container mx-auto flex h-16 items-center justify-between px-4">
            <Link href="/" className="flex items-center gap-2">
              <Shield className="h-8 w-8 text-cyan-500" />
              <span className="text-xl font-bold text-white">CERTLAB AI Inc.</span>
            </Link>
            <button onClick={resetSimulation} className="text-slate-300 hover:text-white">
              취소
            </button>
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
                    <span className="text-lg font-medium text-white">{steps[currentStep]?.label}</span>
                  </div>
                  <p className="text-sm text-slate-500">{currentStep + 1} / {steps.length} 단계 진행중</p>
                </div>
                <div className="mt-8 w-full max-w-md">
                  <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-cyan-500 to-cyan-400 transition-all" style={{ width: `${((currentStep + 1) / steps.length) * 100}%` }}></div>
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-6 text-center text-sm text-slate-500">잠시만 기다려주세요...</div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950">
      <header className="sticky top-0 z-50 border-b border-slate-800 bg-slate-950/80 backdrop-blur-md">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2">
            <Shield className="h-8 w-8 text-cyan-500" />
            <span className="text-xl font-bold text-white">{process.env.NEXT_PUBLIC_BRAND_NAME || 'Ailly'}</span>
          </Link>
          <div className="flex items-center gap-4">
            <button onClick={startSimulation} className="flex items-center gap-2 text-slate-300 hover:text-cyan-400">
              <Play className="h-4 w-4" />시뮬레이션
            </button>
            <Link href="/login" className="text-slate-300 hover:text-white">로그인</Link>
            <Link href="/register" className="bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-lg font-medium">회원가입</Link>
          </div>
        </div>
      </header>
      <main className="container mx-auto px-4 py-12">
        {simState === 'complete' ? (
          <div className="mb-8 rounded-xl border border-green-900/50 bg-green-950/20 p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-900/30">
                  <CheckCircle className="h-5 w-5 text-green-400" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-white">시뮬레이션 완료</h2>
                  <p className="mt-1 text-sm text-slate-400">샘플 서버에 대한 보안 진단이 완료되었습니다.</p>
                </div>
              </div>
              <button onClick={resetSimulation} className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:text-white hover:border-cyan-500">
                <RefreshCw className="h-4 w-4" />다시 하기
              </button>
            </div>
          </div>
        ) : (
          <div className="mb-8 rounded-xl border border-cyan-900/50 bg-cyan-950/20 p-6">
            <div className="flex flex-col sm:flex-row items-start gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-cyan-900/30">
                <FileText className="h-5 w-5 text-cyan-400" />
              </div>
              <div className="flex-1">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-semibold text-white">데모 체험</h2>
                    <p className="mt-1 text-sm text-slate-400">샘플 데이터를 보여주는 데모 페이지입니다.</p>
                  </div>
                  <button onClick={startSimulation} className="flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-lg font-medium shrink-0">
                    <Play className="h-4 w-4" />시뮬레이션 시작
                  </button>
                </div>
                <div className="mt-3 flex gap-2">
                  <span className="rounded-full bg-yellow-900/50 px-3 py-1 text-xs font-medium text-yellow-400">AI 분석 보고서 준비 중</span>
                  <span className="rounded-full bg-yellow-900/50 px-3 py-1 text-xs font-medium text-yellow-400">ISMS-P 문서 자동화 준비 중</span>
                </div>
              </div>
            </div>
          </div>
        )}
        <div className="mb-8 grid gap-4 md:grid-cols-4">
          <div className="rounded-xl border border-red-900/50 bg-red-950/20 p-4">
            <div className="flex items-center gap-2 text-red-400 mb-2"><AlertTriangle className="h-5 w-5" /><span className="text-sm font-medium">CRITICAL</span></div>
            <p className="text-2xl font-bold text-red-400">1</p>
            <p className="text-xs text-slate-500 mt-1">즉시 조치 필요</p>
          </div>
          {/* Coming Soon Banner */}
          <div className="rounded-xl border border-purple-900/50 bg-purple-950/20 p-4 mb-6">
            <div className="flex items-center gap-2 text-purple-400 mb-2"><Brain className="h-5 w-5" /><span className="text-sm font-medium">COMING SOON</span></div>
            <p className="text-sm text-slate-300">ISMS-P 자동화 기능은 준비 중입니다. 문의를 통해 맞춤 서비스를 받으세요.</p>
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