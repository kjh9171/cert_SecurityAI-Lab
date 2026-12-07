'use client';
import { useState, useEffect } from 'react';
import Link from '@/lib/router-link';
import { CheckCircle, ArrowRight, Loader2 } from 'lucide-react';

interface Stats {
  total_assets: number;
  total_scans: number;
  gap_assessed: number;
  gap_total: number;
}

export default function Onboarding() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/dashboard/stats')
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled && data.stats) setStats(data.stats);
      })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const step1Done = (stats?.total_assets ?? 0) > 0;
  const step2Done = (stats?.total_scans ?? 0) > 0;
  const step3Done = (stats?.gap_assessed ?? 0) > 0;

  const steps = [
    { num: 1, title: '자산 등록', desc: '서버, 네트워크, 데이터베이스 자산을 등록하세요.', done: step1Done, href: '/assets' },
    { num: 2, title: '진단 실행', desc: 'AI 진단 스크립트를 실행하여 취약점을 발견하세요.', done: step2Done, href: '/scan' },
    { num: 3, title: '보고서 작성', desc: 'Gap 분석과 운영명세서를 완성하세요.', done: step3Done, href: '/gap' },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-10 break-keep">
      <header className="space-y-3">
        <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-white/40">
          <span aria-hidden className="inline-block h-[3px] w-[3px] bg-white/50" />
          Onboarding · 시작 가이드
        </p>
        <h1 className="text-[1.85rem] font-semibold leading-tight tracking-[-0.03em] text-[#ededef] md:text-[2.25rem]">
          보안 컴플라이언스를 시작하세요
        </h1>
        <p className="max-w-xl text-[13px] leading-relaxed text-white/45">
          3단계로 ISMS-P 대응을 완성합니다. Pro 업그레이드로 PDF 보고서와 Gap 분석을 잠금 해제하세요.
        </p>
      </header>

      {loading ? (
        <div className="flex h-40 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-white/40" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-px border border-white/[0.08] bg-white/[0.08] sm:grid-cols-3">
          {steps.map((s) => (
            <Link key={s.num} href={s.href} className="group block bg-[#111114] p-6 transition-colors hover:bg-white/[0.02]">
              <div className="mb-3 flex items-center gap-3">
                <span className={`flex h-8 w-8 items-center justify-center border font-mono text-[11px] ${s.done ? 'border-white/40 text-white' : 'border-white/15 text-white/40'}`}>
                  {s.done ? <CheckCircle className="h-4 w-4" strokeWidth={1.6} /> : String(s.num).padStart(2, '0')}
                </span>
                <h3 className="text-[15px] font-semibold tracking-tight text-[#ededef]">{s.title}</h3>
              </div>
              <p className="text-[13px] leading-relaxed text-white/40">{s.desc}</p>
              {s.done ? (
                <span className="mt-3 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.12em] text-emerald-400/80">
                  <CheckCircle className="h-3 w-3" /> 완료
                </span>
              ) : (
                <span className="mt-3 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.12em] text-white/40 transition-colors group-hover:text-white">
                  시작하기 <ArrowRight className="h-3 w-3" />
                </span>
              )}
            </Link>
          ))}
        </div>
      )}

      <div className="border border-white/[0.08] bg-[#111114] p-8">
        <h3 className="text-lg font-semibold tracking-tight text-[#ededef]">다음 단계로 이어가기</h3>
        <p className="mt-2 text-[13px] leading-relaxed text-white/45">
          자산 등록 후 진단을 실행하면 AI가 취약점을 분석합니다. <span className="text-white">Pro 플랜</span>으로 PDF 보고서와 Gap 분석 기능을 활성화하세요.
        </p>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <Link href="/assets" className="inline-flex items-center justify-center gap-2 border border-[#ededef] bg-[#ededef] px-6 py-3 text-[13px] font-medium text-[#09090b] transition-colors hover:bg-transparent hover:text-[#ededef]">
            자산 등록하기 <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/pricing-comparison" className="inline-flex items-center justify-center gap-2 border border-white/20 px-6 py-3 text-[13px] font-medium text-white/80 transition-colors hover:border-white hover:text-white">
            Pro 업그레이드
          </Link>
        </div>
      </div>
    </div>
  );
}
