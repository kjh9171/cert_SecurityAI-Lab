'use client';

import React from 'react';
import Link from 'next/link';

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
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg h-full">
      <h3 className="text-sm font-bold text-white mb-3">빠른 액션</h3>
      <div className="space-y-2.5">
        {actions.map((action) => (
          <Link
            key={action.title}
            href={action.disabled ? '#' : action.href}
            className={`block p-3 rounded-lg border transition-all ${
              action.disabled
                ? 'bg-slate-950/30 border-slate-800/50 opacity-50 cursor-not-allowed'
                : 'bg-slate-950/50 border-slate-800 hover:border-brand-accent/40 hover:bg-slate-950/80'
            }`}
            onClick={(e) => action.disabled && e.preventDefault()}
          >
            <div className="flex items-start gap-3">
              <span className="text-lg flex-shrink-0 mt-0.5">{action.icon}</span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-semibold text-white">{action.title}</span>
                  {action.disabled && (
                    <span className="text-[10px] text-slate-500 bg-slate-800 px-1.5 py-0.5 rounded">
                      잠김
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-tight">
                  {action.disabled ? action.disabledReason : action.description}
                </p>
                {!action.disabled && (
                  <span className="text-[11px] text-brand-accent font-medium mt-1 inline-block">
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
