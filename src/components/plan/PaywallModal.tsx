'use client';
import { Button } from '@/app/(app)/ui/Button';
import Link from '@/lib/router-link';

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-md break-keep border border-default bg-white p-6">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center text-muted">
            <svg className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <h2 className="mb-2 text-xl font-medium tracking-[-0.02em] text-primary">{title}</h2>
          <p className="text-sm leading-relaxed text-secondary">
            {description || `"${feature}" 기능은 Pro 플랜 이상에서 이용 가능합니다.`}
          </p>
        </div>

        <div className="mb-6 space-y-3 border border-default p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-secondary">자산 등록</span>
            <span className="font-mono text-[12px]"><span className="text-muted">1개</span> → <span className="text-secondary">무제한</span></span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-secondary">진단 횟수</span>
            <span className="font-mono text-[12px]"><span className="text-muted">1회</span> → <span className="text-secondary">무제한</span></span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-secondary">PDF 리포트</span>
            <span className="font-mono text-[12px]"><span className="text-muted">제한</span> → <span className="text-secondary">전체</span></span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-secondary">ISMS-P 갭분석</span>
            <span className="font-mono text-[12px]"><span className="text-muted">불가</span> → <span className="text-secondary">전체</span></span>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <Link href="/pricing" className="w-full">
            <Button variant="primary" className="w-full text-sm">
              Pro 플랜 업그레이드하기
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
