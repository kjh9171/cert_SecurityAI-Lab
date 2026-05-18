'use client';

import { AlertTriangle, Shield, Info } from 'lucide-react';

interface TabSummaryProps {
  score: number;
  criticalCount: number;
  highCount: number;
  mediumCount: number;
  lowCount: number;
  aiSummary: string;
  criticalItems: Array<{ id: string; title: string; fix: string; isms: string }>;
}

export default function TabSummary({ 
  score, 
  criticalCount, 
  highCount, 
  mediumCount, 
  lowCount,
  aiSummary,
  criticalItems
}: TabSummaryProps) {
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const filled = circumference * (score / 100);
  const offset = circumference * 0.25;

  return (
    <div className="space-y-6">
      {/* 종합 보안 점수 */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
        <div className="flex items-center gap-6">
          {/* SVG 도넛 차트 */}
          <svg width="100" height="100" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r={radius} fill="none" stroke="#FCEBEB" strokeWidth="8" />
            <circle
              cx="50" cy="50" r={radius} fill="none" stroke="#E24B4A" strokeWidth="8"
              strokeDasharray={`${filled} ${circumference - filled}`}
              strokeDashoffset={offset}
              strokeLinecap="round"
              transform="rotate(-90 50 50)"
            />
            <text x="50" y="56" textAnchor="middle" fontSize="18" fontWeight="bold" fill="#E24B4A">{score}</text>
            <text x="50" y="63" textAnchor="middle" fontSize="8" fill="#888">/ 100</text>
          </svg>

          {/* 등급 및 심각도 요약 */}
          <div className="flex-1">
            <div className="font-medium text-white mb-2">
              보안 등급: <span style={{ color: '#ef4444' }}>위험 (D)</span>
            </div>
            <p className="text-xs text-slate-400 mb-3 leading-relaxed">
              전체 {criticalCount + highCount + mediumCount + lowCount}개 항목 중 취약점 발견. 
              치명 {criticalCount}건에 대한 즉각적인 조치가 필요합니다.
            </p>

            {/* 심각도별 카운트 */}
            <div className="flex gap-2">
              {[
                ['치명', criticalCount, '#FCEBEB', '#A32D2D'],
                ['높음', highCount, '#FAEEDA', '#854F0B'],
                ['보통', mediumCount, '#E6F1FB', '#185FA5'],
                ['낮음', lowCount, '#EAF3DE', '#3B6D11'],
              ].map(([label, count, bg, color]) => (
                <div 
                  key={label} 
                  className="px-3 py-1.5 rounded-lg text-center"
                  style={{ background: bg as string, color: color as string }}
                >
                  <p style={{ fontWeight: 600, fontSize: '14px' }}>{count}</p>
                  <p style={{ fontSize: '9px' }}>{label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* AI 종합 분석 */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
        <div className="flex items-center gap-2 font-medium mb-3 text-white">
          <Shield className="h-4 w-4 text-cyan-400" /> AI 종합 분석 총평
        </div>
        <p className="text-sm text-slate-400 leading-relaxed">
          {aiSummary || '본 시스템은 계정 관리 및 네트워크 접근 통제 영역에서 치명적 수준의 취약점이 다수 확인되었습니다. 특히 SSH root 로그인 허용 및 패스워드 복잡성 미설정은 외부 공격자의 시스템 장악으로 이어질 수 있어 최우선 조치가 필요합니다.'}
        </p>
      </div>

      {/* 치명 항목 즉시 조치 */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
        <div className="font-medium mb-4 text-white flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-red-500" />
          즉시 조치 필요 — 치명 항목 ({criticalCount}건)
        </div>
        
        {criticalItems.length > 0 ? (
          <div className="space-y-3">
            {criticalItems.slice(0, 3).map((item, idx) => (
              <div 
                key={idx}
                className="flex items-start gap-3 p-3 rounded-lg bg-red-900/10 border border-red-900/20"
              >
                <AlertTriangle className="h-4 w-4 text-red-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-white">{item.title}</p>
                  <p className="text-xs text-slate-500 mt-1 font-mono">
                    {item.id} · ISMS-P {item.isms} · {item.fix}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-400">치명 항목이 없습니다.</p>
        )}
      </div>
    </div>
  );
}
