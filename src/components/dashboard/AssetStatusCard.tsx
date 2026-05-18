'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Server, RefreshCw, AlertCircle, AlertTriangle, Info } from 'lucide-react';
import { ASSETS_DATA, SCRIPTS, SEV, scoreColor } from '@/data/mock-data';
import { useMockDataVisible } from '@/lib/mock-data-context';

interface AssetStatusCardProps {
  onStartDiagnosis: (assetId: string) => void;
}

export default function AssetStatusCard({ onStartDiagnosis }: AssetStatusCardProps) {
  const [scriptOpen, setScriptOpen] = useState(false);
  const { visible } = useMockDataVisible();

  if (!visible) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
        <h3 className="text-lg font-semibold text-white mb-4">자산 진단 현황</h3>
        <p className="text-center text-slate-500 py-8">등록된 자산이 없습니다</p>
      </div>
    );
  }

  const asset = ASSETS_DATA[0];
  const script = SCRIPTS[asset.type as keyof typeof SCRIPTS];
  const typeStyle = {
    linux:   { bg: "#E1F5EE", color: "#0F6E56", label: "Linux"   },
    windows: { bg: "#E6F1FB", color: "#185FA5", label: "Windows" },
    network: { bg: "#FAEEDA", color: "#854F0B", label: "Network" },
  }[asset.type];

  const handleCopy = () => {
    navigator.clipboard.writeText(script.cmd);
    alert('명령어가 복사되었습니다!');
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
      <h3 className="text-lg font-semibold text-white mb-4">자산 진단 현황</h3>
      
      <div className="space-y-3">
        {ASSETS_DATA.map((a) => (
          <div key={a.id} className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-800/30 p-4 hover:border-cyan-700 transition-colors">
            <div className="flex items-center gap-4 flex-1">
              <div 
                className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                  a.type === 'linux' ? 'bg-emerald-900/30' : 
                  a.type === 'windows' ? 'bg-blue-900/30' : 'bg-amber-900/30'
                }`}
              >
                <Server className="h-5 w-5 text-cyan-400" />
              </div>
              <div>
                <p className="font-medium text-white">{a.name}</p>
                <p className="text-sm text-slate-500">
                  {a.os} · {a.ip}
                  {a.status === 'done' && (
                    <> · 최근: {new Date(a.lastScan!).toLocaleDateString('ko-KR')}</>
                  )}
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              {a.status === 'done' ? (
                <>
                  <span 
                    className={`text-lg font-bold ${scoreColor(a.score as number)}`}
                    style={{ color: scoreColor(a.score as number) }}
                  >
                    {a.score}점
                  </span>
                  
                  <div className="flex gap-1">
                    {a.critical > 0 && (
                      <span 
                        className="text-[10px] px-1.5 py-0.5 rounded bg-red-900/30 text-red-400 font-medium"
                        style={{ backgroundColor: SEV.CRITICAL.light, color: SEV.CRITICAL.dark }}
                      >
                        C:{a.critical}
                      </span>
                    )}
                    {a.high > 0 && (
                      <span 
                        className="text-[10px] px-1.5 py-0.5 rounded bg-orange-900/30 text-orange-400 font-medium"
                        style={{ backgroundColor: SEV.HIGH.light, color: SEV.HIGH.dark }}
                      >
                        H:{a.high}
                      </span>
                    )}
                  </div>
                  
                  <button 
                    onClick={() => onStartDiagnosis(a.id)}
                    className="rounded-lg border border-slate-600 hover:border-cyan-500 px-3 py-1.5 text-xs text-slate-300 hover:text-white transition-colors"
                  >
                    재진단
                  </button>
                </>
              ) : (
                <button 
                  onClick={() => onStartDiagnosis(a.id)}
                  className="rounded-lg bg-cyan-600 hover:bg-cyan-500 px-3 py-1.5 text-xs font-medium text-white transition-colors"
                >
                  진단 시작
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
      
      {ASSETS_DATA.length === 0 && (
        <p className="text-center text-slate-500 py-8">등록된 자산이 없습니다</p>
      )}
    </div>
  );
}
