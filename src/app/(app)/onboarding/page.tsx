'use client';
import { useState, useEffect } from 'react';
import { Button } from '@/app/(app)/ui/Button';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CheckCircle, Shield, ArrowRight, Sparkles, Loader2 } from 'lucide-react';

interface Stats {
  total_assets: number;
  total_scans: number;
  gap_assessed: number;
  gap_total: number;
}

export default function Onboarding() {
  const router = useRouter();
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
    <div className="min-h-screen bg-gradient-to-b from-[#0A0E1A] via-[#0D1321] to-[#080B11] text-white px-6 py-16">
      <div className="max-w-3xl mx-auto space-y-10">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full bg-cyan-500/10 border border-cyan-500/20 px-3 py-1 text-xs font-bold text-cyan-300 mb-2">
            <Shield className="w-3.5 h-3.5" /> 온보딩 가이드
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">보안 컴플라이언스를 시작하세요</h1>
          <p className="text-slate-400">3단계로 ISMS-P 대응을 완성합니다. Pro 업그레이드로 PDF 보고서와 Gap 분석을 잠금 해제하세요.</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-40">
            <Loader2 className="w-8 h-8 animate-spin text-cyan-400" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {steps.map((s) => (
              <Link key={s.num} href={s.href} className="block group">
                <div className={`rounded-2xl p-6 border transition h-full ${s.done ? 'bg-emerald-900/20 border-emerald-500/30' : 'bg-[#111827] border-white/10 group-hover:border-cyan-500/30'}`}>
                  <div className="flex items-center gap-3 mb-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-extrabold ${s.done ? 'bg-emerald-500 text-white' : 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/20'}`}>
                      {s.done ? <CheckCircle className="w-4 h-4" /> : s.num}
                    </div>
                    <h3 className="font-bold text-lg">{s.title}</h3>
                  </div>
                  <p className="text-sm text-slate-400">{s.desc}</p>
                  {s.done && <span className="inline-flex items-center gap-1 text-emerald-300 text-xs font-semibold mt-3"><CheckCircle className="w-3 h-3" /> 완료</span>}
                  {!s.done && <span className="inline-flex items-center gap-1 text-cyan-300 text-xs font-semibold mt-3 group-hover:underline">시작하기 <ArrowRight className="w-3 h-3" /></span>}
                </div>
              </Link>
            ))}
          </div>
        )}

        <div className="rounded-2xl bg-gradient-to-r from-cyan-900/30 to-indigo-900/30 border border-cyan-400/20 p-8 text-center space-y-4 shadow-2xl shadow-cyan-500/10">
          <h3 className="text-xl font-extrabold text-white">다음 단계로 이어가기</h3>
          <p className="text-slate-400 text-sm">자산 등록 후 진단을 실행하면 AI가 취약점을 분석합니다. <span className="text-cyan-300 font-semibold">Pro 플랜</span>으로 PDF 보고서와 Gap 분석 기능을 활성화하세요.</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <Link href="/assets" className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-[#080B11] font-extrabold px-6 py-3 shadow-lg shadow-cyan-500/20 transition-colors">
              자산 등록하기 <ArrowRight className="w-4 h-4" />
            </Link>
            <Link href="/pricing-comparison" className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white font-semibold px-6 py-3 transition-colors">
              <Sparkles className="w-4 h-4 text-amber-300" /> Pro 업그레이드
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
