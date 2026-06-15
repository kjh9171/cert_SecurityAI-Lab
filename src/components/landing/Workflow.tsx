// src/components/landing/Workflow.tsx
"use client";

import { icons } from "./Icons";

const flowSteps = [
  { icon: 'server', title: '자산 선택', desc: '진단할 서버/네트워크 자산을 선택' },
  { icon: 'download', title: '스크립트 다운로드', desc: '자산 유형별 진단 스크립트 다운로드' },
  { icon: 'terminal', title: '서버 실행', desc: '대상 서버에서 스크립트 실행' },
  { icon: 'upload', title: '결과 업로드', desc: '결과 파일 업로드' },
  { icon: 'ai', title: 'AI 분석', desc: 'AI 취약점 분석 + ISMS-P 매핑' },
  { icon: 'report', title: '보고서', desc: '종합 보고서 확인 및 다운로드' },
];

export default function Workflow() {
  return (
    <div className="mb-12">
      <h2 className="text-xs font-bold text-slate-500 tracking-widest uppercase mb-5">진단 흐름</h2>
      <div className="grid grid-cols-3 xl:grid-cols-6 gap-3">
        {flowSteps.map((step, i) => (
          <div key={i} className="relative group">
            <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-5 text-center hover:bg-white/[0.06] hover:border-white/[0.12] transition-all duration-300">
              <div className="mb-3 flex justify-center">{icons[step.icon as keyof typeof icons]}</div>
              <p className="text-[11px] font-bold text-slate-300 mb-0.5">{step.title}</p>
              <p className="text-[9px] text-slate-500 leading-tight">{step.desc}</p>
            </div>
            {i < flowSteps.length - 1 && (
              <div className="hidden xl:block absolute -right-2 top-1/2 -translate-y-1/2 text-slate-600 text-xs">→</div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
