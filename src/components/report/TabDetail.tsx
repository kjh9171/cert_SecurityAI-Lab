'use client';

import { useState } from 'react';
import { AlertCircle, AlertTriangle, Info } from 'lucide-react';
import { SEV } from '@/data/mock-data';

interface TabDetailProps {
  vulnerabilities: any[];
}

const SEV_ORDER = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];

export default function TabDetail({ vulnerabilities }: TabDetailProps) {
  const [filter, setFilter] = useState<'ALL' | 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'>('ALL');

  const filteredVulns = filter === 'ALL'
    ? vulnerabilities
    : vulnerabilities.filter((v: any) => v.severity === filter);

  const sortedVulns = [...filteredVulns].sort((a, b) => {
    const aIdx = SEV_ORDER.indexOf(a.severity);
    const bIdx = SEV_ORDER.indexOf(b.severity);
    return aIdx - bIdx;
  });

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
      {/* 필터 버튼 */}
      <div className="flex flex-wrap gap-2 mb-4">
        {['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s as any)}
            className={`px-3 py-1.5 rounded-full text-xs transition-colors ${
              filter === s
                ? 'bg-cyan-600 text-white'
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            }`}
          >
            {s === 'ALL' ? `전체 (${vulnerabilities.length})` : SEV[s as keyof typeof SEV]?.label || s}
          </button>
        ))}
      </div>

      {/* 취약점 목록 */}
      {sortedVulns.length === 0 ? (
        <p className="text-center text-slate-500 py-8">취약점이 없습니다.</p>
      ) : (
        <div className="space-y-3">
          {sortedVulns.map((v: any, idx: number) => {
            const s = SEV[v.severity as keyof typeof SEV] || SEV.MEDIUM;
            const SeverityIcon = v.severity === 'CRITICAL' ? AlertCircle : v.severity === 'HIGH' ? AlertTriangle : Info;
            return (
              <div key={v.id || idx} className="flex items-start gap-3 p-4 rounded-lg border border-slate-800 transition-colors">
                <span className="px-2 py-1 rounded text-xs font-medium flex-shrink-0 mt-1"
                  style={{ backgroundColor: s.light, color: s.dark }}
                >
                  {s.label}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white mb-2">{v.item || v.title || v.name}</p>
                  <div className="flex flex-wrap gap-2 text-xs text-slate-500 mb-2">
                    {v.id && <span style={{ fontFamily: 'monospace' }}>{v.id}</span>}
                    {v.category && <><span>·</span><span>{v.category}</span></>}
                    {v.isms && <><span>·</span><span>ISMS-P {v.isms}</span></>}
                    {v.status && (
                      <span className={`px-1.5 py-0.5 rounded ${
                        v.status === '조치완료' || v.status === 'FIXED' || v.status === 'RESOLVED'
                          ? 'bg-green-900/30 text-green-400'
                          : 'bg-red-900/30 text-red-400'
                      }`}>
                        {v.status}
                      </span>
                    )}
                  </div>
                  {v.description && (
                    <p className="text-xs text-slate-400 mb-1">{v.description}</p>
                  )}
                  {(v.fix || v.remediation) && (
                    <p className="text-xs text-slate-500 font-mono">
                      → {v.fix || v.remediation?.action || v.remediation}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
