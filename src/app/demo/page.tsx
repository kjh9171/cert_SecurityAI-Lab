'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Shield, AlertTriangle, CheckCircle, FileText, ArrowRight, Lock,
  Brain, Download, FileSpreadsheet,
} from 'lucide-react';

export default function DemoPage() {
  const [downloading, setDownloading] = useState(false);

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
                  <p className="mt-1 text-sm text-slate-400">회원가입 후 실제 서비스를 경험해보세요.</p>
                </div>
                <Link href="/register" className="flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-lg font-medium shrink-0">
                  무료로 시작하기 <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-3 mb-8">
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6 text-left">
            <Brain className="h-8 w-8 text-cyan-400 mb-4" />
            <h3 className="text-lg font-semibold text-white mb-2">갭분석 엔진</h3>
            <p className="text-sm text-slate-400">ISMS-P 114개 통제항목 대비 자동 진단</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6 text-left">
            <FileSpreadsheet className="h-8 w-8 text-cyan-400 mb-4" />
            <h3 className="text-lg font-semibold text-white mb-2">운영명세서</h3>
            <p className="text-sm text-slate-400">Scope 기반 템플릿 자동 생성 및 PDF 다운로드</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6 text-left">
            <Download className="h-8 w-8 text-cyan-400 mb-4" />
            <h3 className="text-lg font-semibold text-white mb-2">보고서 다운로드</h3>
            <p className="text-sm text-slate-400">분석 결과를 통합한 최종 보고서 PDF 생성</p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-white">이제 직접 진단해보세요</h3>
              <p className="mt-1 text-slate-400">무료 플랜으로 월 1회 서버 진단을 경험할 수 있습니다.</p>
            </div>
            <div className="flex gap-3">
              <Link href="/register" className="inline-flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-lg font-medium">
                무료로 시작<ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/login" className="inline-flex items-center gap-2 border border-slate-700 hover:border-cyan-500 text-slate-300 px-4 py-2 rounded-lg font-medium">
                <Lock className="h-4 w-4" />로그인
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
