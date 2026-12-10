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
        <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#737373]">
          <span aria-hidden className="inline-block h-[3px] w-[3px] bg-[#acacac]" />
          Onboarding · 시작 가이드
        </p>
        <h1 className="text-[1.85rem] font-semibold leading-tight tracking-[-0.03em] text-[#1a1a1a] md:text-[2.25rem]">
          보안 컴플라이언스를 시작하세요
        </h1>
        <p className="max-w-xl text-[13px] leading-relaxed text-[#6b6b6b]">
          3단계로 ISMS-P 대응을 완성합니다. Pro 업그레이드로 PDF 보고서와 Gap 분석을 잠금 해제하세요.
        </p>
      </header>

      {loading ? (
        <div className="flex h-40 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#737373]" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-px border border-[#e5e7eb] bg-[#ececec] sm:grid-cols-3">
          {steps.map((s) => (
            <Link key={s.num} href={s.href} className="group block bg-white p-6 transition-colors hover:bg-[#fafafa]">
              <div className="mb-3 flex items-center gap-3">
                <span className={`flex h-8 w-8 items-center justify-center border font-mono text-[11px] ${s.done ? 'border-[#b0b0b0] text-[#1a1a1a]' : 'border-[#d9dde3] text-[#737373]'}`}>
                  {s.done ? <CheckCircle className="h-4 w-4" strokeWidth={1.6} /> : String(s.num).padStart(2, '0')}
                </span>
                <h3 className="text-[15px] font-semibold tracking-tight text-[#1a1a1a]">{s.title}</h3>
              </div>
              <p className="text-[13px] leading-relaxed text-[#737373]">{s.desc}</p>
              {s.done ? (
                <span className="mt-3 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.12em] text-emerald-600/80">
                  <CheckCircle className="h-3 w-3" /> 완료
                </span>
              ) : (
                <span className="mt-3 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#737373] transition-colors group-hover:text-[#03c75a]">
                  시작하기 <ArrowRight className="h-3 w-3" />
                </span>
              )}
            </Link>
          ))}
        </div>
      )}

      <div className="border border-[#e5e7eb] bg-white p-8">
        <h3 className="text-lg font-semibold tracking-tight text-[#1a1a1a]">다음 단계로 이어가기</h3>
        <p className="mt-2 text-[13px] leading-relaxed text-[#6b6b6b]">
          자산 등록 후 진단을 실행하면 AI가 취약점을 분석합니다. <span className="text-[#1a1a1a]">Pro 플랜</span>으로 PDF 보고서와 Gap 분석 기능을 활성화하세요.
        </p>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <Link href="/assets" className="inline-flex items-center justify-center gap-2 border border-[#03c75a] bg-[#03c75a] px-6 py-3 text-[13px] font-medium text-white transition-colors hover:bg-transparent hover:text-[#03c75a]">
            자산 등록하기 <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/pricing-comparison" className="inline-flex items-center justify-center gap-2 border border-[#d1d5db] px-6 py-3 text-[13px] font-medium text-[#3a3a3a] transition-colors hover:border-[#03c75a] hover:text-[#03c75a]">
            Pro 업그레이드
          </Link>
        </div>
      </div>
    </div>
  );
}
