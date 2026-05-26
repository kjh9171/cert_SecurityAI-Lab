'use client';
import { Button } from '@/app/(app)/ui/Button';
import Link from 'next/link';

interface PaywallModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  feature: string;
}

export default function PaywallModal({
  isOpen,
  onClose,
  title = '프리미엄 기능',
  description,
  feature,
}: PaywallModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-md mx-4 p-6">
        <div className="text-center mb-6">
          <div className="w-16 h-16 rounded-full bg-brand-accent/10 flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl">🔒</span>
          </div>
          <h2 className="text-xl font-bold text-white mb-2">{title}</h2>
          <p className="text-sm text-text-secondary">
            {description || `"${feature}" 기능은 Pro 플랜 이상에서 이용 가능합니다.`}
          </p>
        </div>

        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 mb-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-text-secondary">📋 자산 등록</span>
            <span className="text-xs"><span className="text-red-400">1개</span> → <span className="text-green-400">무제한</span></span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-text-secondary">🔍 진단 횟수</span>
            <span className="text-xs"><span className="text-red-400">1회</span> → <span className="text-green-400">무제한</span></span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-text-secondary">📄 PDF 리포트</span>
            <span className="text-xs"><span className="text-red-400">제한</span> → <span className="text-green-400">전체</span></span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-text-secondary">📊 ISMS-P 갭분석</span>
            <span className="text-xs"><span className="text-red-400">불가</span> → <span className="text-green-400">전체</span></span>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <Link href="/pricing-comparison" className="w-full">
            <Button variant="primary" className="w-full text-sm">
              🚀 Pro 플랜 업그레이드하기
            </Button>
          </Link>
          <Button variant="outline" className="w-full text-sm" onClick={onClose}>
            다음에 하기
          </Button>
        </div>
      </div>
    </div>
  );
}
