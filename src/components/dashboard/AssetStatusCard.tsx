'use client';

import { useState, useEffect } from 'react';
import { Server } from 'lucide-react';
import { SCRIPTS, SEV, scoreColor } from '@/data/mock-data';

interface Asset {
  id: string;
  name: string;
  type: string;
  os: string;
  ip: string;
  lastScan: string;
  score: number;
  status: string;
  critical: number;
  high: number;
  medium: number;
  low: number;
}

interface AssetStatusCardProps {
  onStartDiagnosis: (assetId: string) => void;
}

export default function AssetStatusCard({ onStartDiagnosis }: AssetStatusCardProps) {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAssets();
  }, []);

  const fetchAssets = async () => {
    try {
      const res = await fetch('/api/assets');
      if (res.ok) {
        const data = await res.json();
        setAssets(data.assets || []);
      }
    } catch (err) {
      console.error('Failed to fetch assets:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
        <h3 className="text-lg font-semibold text-white mb-4">자산 진단 현황</h3>
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-lg bg-slate-800" />
          ))}
        </div>
      </div>
    );
  }

  if (assets.length === 0) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
        <h3 className="text-lg font-semibold text-white mb-4">자산 진단 현황</h3>
        <p className="text-center text-slate-500 py-8">등록된 자산이 없습니다</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
      <h3 className="text-lg font-semibold text-white mb-4">자산 진단 현황</h3>

      <div className="space-y-3">
        {assets.map((a) => {
          const script = SCRIPTS[a.type as keyof typeof SCRIPTS];
          return (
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
                    {a.status === 'done' && a.lastScan && (
                      <> · 최근: {a.lastScan}</>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {a.status === 'done' && a.score > 0 ? (
                  <>
                    <span
                      className="text-lg font-bold"
                      style={{ color: scoreColor(a.score) }}
                    >
                      {a.score}점
                    </span>

                    <div className="flex gap-1">
                      {a.critical > 0 && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded font-medium" style={{ backgroundColor: SEV.CRITICAL.light, color: SEV.CRITICAL.dark }}>
                          C:{a.critical}
                        </span>
                      )}
                      {a.high > 0 && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded font-medium" style={{ backgroundColor: SEV.HIGH.light, color: SEV.HIGH.dark }}>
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
          );
        })}
      </div>
    </div>
  );
}
