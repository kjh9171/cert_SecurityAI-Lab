// src/components/landing/Values.tsx
"use client";

import { icons } from "./Icons";

const values = [
  {
    icon: 'cost',
    title: '비용 절감',
    desc: '전통적인 보안 컨설팅 대비 80% 저렴한 비용으로 상시 모니터링 체계를 구축하세요.*',
    from: 'from-amber-500/20',
    to: 'to-orange-500/20',
    iconColor: 'text-amber-400',
  },
  {
    icon: 'zap',
    title: '즉시 시작',
    desc: '복잡한 설치 없이 회원가입 후 5분 만에 첫 진단. AI가 자동으로 취약점을 분석합니다.',
    from: 'from-cyan-500/20',
    to: 'to-blue-500/20',
    iconColor: 'text-cyan-400',
  },
  {
    icon: 'shield',
    title: 'ISMS-P 대응',
    desc: 'ISMS-P 인증 심사를 위한 갭 분석 리포트를 자동 생성하여 심사를 준비하세요.',
    from: 'from-emerald-500/20',
    to: 'to-teal-500/20',
    iconColor: 'text-emerald-400',
  },
];

export default function Values() {
  return (
    <div className="grid grid-cols-3 gap-4 mb-8">
      {values.map((v, i) => (
        <div key={i} className={`bg-gradient-to-br ${v.from} ${v.to} border border-white/[0.06] rounded-xl p-5`)}>
          <div className={`${v.iconColor} mb-3`}>{icons[v.icon as keyof typeof icons]}</div>
          <h3 className="text-sm font-bold text-white mb-1">{v.title}</h3>
          <p className="text-[11px] text-slate-300 leading-relaxed">{v.desc}</p>
        </div>
      ))}
    </div>
  );
}
