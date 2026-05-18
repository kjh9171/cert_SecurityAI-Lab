'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Server, Plus, Download, Copy, CheckCircle, ChevronRight, X } from 'lucide-react';
import { ASSETS_DATA, SCRIPTS, scoreColor } from '@/data/mock-data';
import { useMockDataVisible } from '@/lib/mock-data-context';

const typeStyle: Record<string, { bg: string; color: string; label: string }> = {
  linux:   { bg: '#E1F5EE', color: '#0F6E56', label: 'Linux'   },
  windows: { bg: '#E6F1FB', color: '#185FA5', label: 'Windows' },
  network: { bg: '#FAEEDA', color: '#854F0B', label: 'Network' },
};

export default function AssetsPage() {
  const router = useRouter();
  const [showAddModal, setShowAddModal] = useState(false);
  const { visible } = useMockDataVisible();

  if (!visible) {
    return (
      <div>
        <div className="flex items-center justify-between mb-5">
          <div>
            <h1 className="text-xl font-bold text-white">자산 관리</h1>
            <p className="mt-1 text-sm text-slate-400">등록된 자산의 진단 현황을 확인하고 스크립트를 다운로드하세요</p>
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-12 text-center">
          <Server className="h-12 w-12 text-slate-600 mx-auto mb-4" />
          <p className="text-slate-400">등록된 자산이 없습니다</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-bold text-white">자산 관리</h1>
          <p className="mt-1 text-sm text-slate-400">등록된 자산의 진단 현황을 확인하고 스크립트를 다운로드하세요</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-cyan-700 bg-cyan-900/30 text-cyan-400 hover:bg-cyan-900/50 text-sm font-medium transition-colors"
        >
          <Plus className="h-4 w-4" /> 자산 추가
        </button>
      </div>

      <div className="space-y-3">
        {ASSETS_DATA.map((a) => (
          <AssetCard key={a.id} asset={a} onStart={(id) => { localStorage.setItem('selectedAssetId', id); router.push('/diagnose'); }} />
        ))}
      </div>

      {showAddModal && <AddAssetModal onClose={() => setShowAddModal(false)} />}
    </div>
  );
}

function SevBadges({ critical, high, medium }: { critical: number; high: number; medium: number }) {
  return (
    <div className="flex gap-1">
      {critical > 0 && <span className="text-[10px] px-1.5 py-0.5 rounded font-medium" style={{ background: '#FCEBEB', color: '#A32D2D' }}>C:{critical}</span>}
      {high > 0 && <span className="text-[10px] px-1.5 py-0.5 rounded font-medium" style={{ background: '#FAEEDA', color: '#854F0B' }}>H:{high}</span>}
      {medium > 0 && <span className="text-[10px] px-1.5 py-0.5 rounded font-medium" style={{ background: '#E6F1FB', color: '#185FA5' }}>M:{medium}</span>}
    </div>
  );
}

function AssetCard({ asset, onStart }: { asset: any; onStart: (id: string) => void }) {
  const [scriptOpen, setScriptOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const ts = typeStyle[asset.type] || typeStyle.linux;
  const script = (SCRIPTS as any)[asset.type];

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0" style={{ background: ts.bg }}>
          <Server className="h-4 w-4" style={{ color: ts.color }} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-medium text-sm text-white">{asset.name}</span>
            <span className="text-[9px] px-1.5 py-0.5 rounded-full font-medium" style={{ background: ts.bg, color: ts.color }}>{ts.label}</span>
          </div>
          <div className="text-[10px] text-slate-500">{asset.os} · {asset.ip}</div>
        </div>
        <div className="flex items-center gap-2">
          {asset.status === 'done' && (
            <div className="font-medium text-sm min-w-[40px] text-right" style={{ color: scoreColor(asset.score) }}>{asset.score}점</div>
          )}
          <button
            onClick={() => setScriptOpen(!scriptOpen)}
            className={`inline-flex items-center gap-1.5 text-[11px] px-2 py-1.5 rounded-md border transition-colors ${
              scriptOpen ? 'border-cyan-700 bg-cyan-900/30 text-cyan-400' : 'border-slate-700 text-slate-400 hover:text-white'
            }`}
          >
            <Download className="h-3 w-3" /> 스크립트
          </button>
          <button
            onClick={() => onStart(asset.id)}
            className={`inline-flex items-center gap-1 text-[11px] px-2.5 py-1.5 rounded-md border font-medium transition-colors ${
              asset.status === 'pending'
                ? 'border-cyan-700 bg-cyan-900/30 text-cyan-400 hover:bg-cyan-900/50'
                : 'border-slate-700 text-slate-400 hover:text-white'
            }`}
          >
            {asset.status === 'pending' ? '진단 시작' : '재진단'}
          </button>
        </div>
      </div>

      {scriptOpen && script && (
        <div className="mt-3 p-3 rounded-lg bg-slate-800/50 text-xs space-y-3">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-cyan-900/30 text-cyan-400 flex items-center justify-center text-[9px] font-medium shrink-0">1</div>
            <div className="flex-1">
              <div className="text-[10px] text-slate-500 mb-1">스크립트 파일 다운로드</div>
              <div className="flex items-center gap-2 p-2 rounded-md bg-slate-900 border border-slate-700 font-mono text-[11px] text-cyan-400">
                <span className="flex-1">{script.file}</span>
                <Download className="h-3 w-3 text-cyan-400 shrink-0" />
              </div>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <div className="w-4 h-4 rounded-full bg-cyan-900/30 text-cyan-400 flex items-center justify-center text-[9px] font-medium shrink-0 mt-0.5">2</div>
            <div className="flex-1">
              <div className="text-[10px] text-slate-500 mb-1">{asset.type === 'linux' ? 'SCP로 서버에 전송' : '서버에 파일 복사'}</div>
              <div className="relative p-2 rounded-md font-mono text-[11px] bg-slate-950 text-emerald-400 break-all">
                {script.scp(asset.ip)}
              </div>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <div className="w-4 h-4 rounded-full bg-cyan-900/30 text-cyan-400 flex items-center justify-center text-[9px] font-medium shrink-0 mt-0.5">3</div>
            <div className="flex-1">
              <div className="text-[10px] text-slate-500 mb-1">스크립트 실행</div>
              <div className="relative p-2 pr-8 rounded-md font-mono text-[11px] bg-slate-950 text-blue-400 break-all">
                {script.cmd}
                <button
                  onClick={() => { navigator.clipboard.writeText(script.cmd); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
                  className="absolute right-2 top-2"
                >
                  {copied ? <CheckCircle className="h-3 w-3 text-green-500" /> : <Copy className="h-3 w-3 text-blue-400" />}
                </button>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
            <CheckCircle className="h-3 w-3 text-green-500 shrink-0" />
            {script.items}개 항목 점검 완료 시 {script.output} 생성
          </div>
        </div>
      )}

      {asset.status === 'done' && !scriptOpen && (
        <div className="flex items-center gap-2 mt-2 pt-2 border-t border-slate-800">
          <SevBadges critical={asset.critical} high={asset.high} medium={asset.medium} />
          <span className="text-[10px] text-slate-600 ml-auto">최근 진단: {new Date(asset.lastScan).toLocaleDateString('ko-KR')}</span>
        </div>
      )}
    </div>
  );
}

function AddAssetModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-sm rounded-xl border border-slate-700 bg-slate-900 p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-medium text-white">새 자산 등록</h3>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white"><X className="h-4 w-4" /></button>
        </div>
        <div className="space-y-3">
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">자산명</label>
            <input placeholder="prod-web-02" className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500" />
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">IP 주소</label>
            <input placeholder="192.168.1.xxx" className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500" />
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">자산 유형</label>
            <select className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white">
              <option value="linux">Linux 서버</option>
              <option value="windows">Windows 서버</option>
              <option value="network">네트워크 장비</option>
            </select>
          </div>
        </div>
        <div className="flex gap-2 mt-5">
          <button onClick={onClose} className="flex-1 py-2 rounded-lg border border-slate-700 text-sm text-slate-300 hover:bg-slate-800 transition-colors">취소</button>
          <button onClick={onClose} className="flex-1 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-sm font-medium text-white transition-colors">등록</button>
        </div>
      </div>
    </div>
  );
}
