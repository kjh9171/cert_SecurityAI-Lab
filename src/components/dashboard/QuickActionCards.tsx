'use client';

import React from 'react';
import Link from '@/lib/router-link';

interface ActionCard {
  icon: string;
  title: string;
  description: string;
  href: string;
  cta: string;
  disabled?: boolean;
  disabledReason?: string;
}

export function QuickActionCards({ actions }: { actions: ActionCard[] }) {
  if (!actions || actions.length === 0) return null;

  return (
    <div className="h-full border border-[#e2e8f0] bg-white p-5">
      <h3 className="mb-3 font-mono text-[10px] uppercase tracking-[0.14em] text-[#737373]">빠른 액션</h3>
      <div className="space-y-2.5">
        {actions.map((action) => (
          <Link
            key={action.title}
            href={action.disabled ? '#' : action.href}
            className={`block border p-3 transition-colors duration-300 ${
              action.disabled
                ? 'cursor-not-allowed border-[#f0f0f0] opacity-40'
                : 'border-[#e2e8f0] hover:border-[#10b981]/50'
            }`}
            onClick={(e) => action.disabled && e.preventDefault()}
          >
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex-shrink-0 text-base opacity-60 grayscale">{action.icon}</span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-medium text-[#1a1a1a]">{action.title}</span>
                  {action.disabled && (
                    <span className="border border-[#e2e8f0] px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] text-[#888888]">
                      잠김
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[11px] leading-tight text-[#7d7d7d]">
                  {action.disabled ? action.disabledReason : action.description}
                </p>
                {!action.disabled && (
                  <span className="mt-1 inline-block font-mono text-[10px] uppercase tracking-[0.08em] text-[#6b6b6b]">
                    {action.cta} →
                  </span>
                )}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function getQuickActions(params: {
  hasAssets: boolean;
  hasScans: boolean;
  hasActiveChecklist: boolean;
  plan: string;
}): ActionCard[] {
  const { hasAssets, hasScans, hasActiveChecklist, plan } = params;
  const isFree = plan === 'FREE';
  const isPro = plan === 'PRO';

  return [
    {
      icon: '🔍',
      title: '새 스캔 시작',
      description: '자산의 취약점을 AI가 자동으로 분석합니다.',
      href: '/scan',
      cta: '스캔하기',
      disabled: !hasAssets,
      disabledReason: '자산을 먼저 등록해주세요',
    },
    {
      icon: '📋',
      title: '체크리스트 계속',
      description: hasActiveChecklist ? '이어서 보안 진단을 완료하세요.' : '보안 현황을 셀프 진단해보세요.',
      href: '/checklist',
      cta: hasActiveChecklist ? '계속하기' : '시작하기',
    },
    {
      icon: '📄',
      title: '리포트 생성',
      description: isFree ? 'Pro 플랜에서 PDF 리포트를 다운로드하세요.' : '보고서를 생성하고 다운로드하세요.',
      href: isFree ? '/pricing' : '/reports',
      cta: isFree ? '업그레이드' : '생성하기',
      disabled: isFree && !hasScans,
      disabledReason: 'Pro 플랜 필요',
    },
    {
      icon: '👥',
      title: '팀원 초대',
      description: '팀원을 초대해 역할을 나눠보세요.',
      href: isFree ? '/pricing' : '/admin',
      cta: isFree && !isPro ? '업그레이드' : '초대하기',
      disabled: isFree,
      disabledReason: 'Pro 플랜 필요',
    },
  ];
}
