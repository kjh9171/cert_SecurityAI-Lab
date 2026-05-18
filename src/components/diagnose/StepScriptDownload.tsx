'use client';

import { useState } from 'react';
import { Download, CheckCircle } from 'lucide-react';
import { ASSETS_DATA, SCRIPTS } from '@/data/mock-data';

interface StepScriptDownloadProps {
  assetId: string;
  onNext: () => void;
}

export default function StepScriptDownload({ assetId, onNext }: StepScriptDownloadProps) {
  const asset = ASSETS_DATA.find(a => a.id === assetId);
  const script = asset ? SCRIPTS[asset.type as keyof typeof SCRIPTS] : null;
  const [copied, setCopied] = useState(false);

  if (!asset || !script) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(script.cmd);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const typeStyle = {
    linux:   { bg: "#E1F5EE", color: "#0F6E56" },
    windows: { bg: "#E6F1FB", color: "#185FA5" },
    network: { bg: "#FAEEDA", color: "#854F0B" },
  }[asset.type];

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
      {/* 헤더 */}
      <h2 className="text-lg font-semibold text-white mb-1">
        스크립트 다운로드 — {asset.name}
      </h2>
      <p className="text-sm text-slate-400 mb-6">
        {asset.type === 'linux' ? 'Linux 서버용' : asset.type === 'windows' ? 'Windows Server 용' : 'Network 장비용'} 
        진단 스크립트 · {script.items}개 항목
      </p>

      {/* 안내 스텝 1: 스크립트 파일 다운로드 */}
      <GuideStep num={1} title="스크립트 파일 다운로드">
        <div 
          className="flex items-center gap-3 mb-3 p-3 rounded-lg"
          style={{ background: '#1E293B' }}
        >
          <span 
            className="text-xs flex-1"
            style={{ fontFamily: 'monospace', color: '#22d3ee' }}
          >
            {script.file}
          </span>
          <a 
            href="#"
            onClick={(e) => { e.preventDefault(); alert('스크립트 다운로드 시작'); }}
            className="flex items-center gap-1.5 rounded border px-2 py-1 text-xs font-medium transition-colors"
            style={{ borderColor: '#0ea5e9', backgroundColor: 'rgba(14, 165, 233, 0.2)', color: '#22d3ee' }}
          >
            <Download className="h-3 w-3" /> 다운로드
          </a>
        </div>
      </GuideStep>

      {/* 안내 스텝 2: 서버에 파일 전송 */}
      <GuideStep num={2} title={asset.type === 'linux' ? 'SCP 로 서버에 전송' : asset.type === 'windows' ? '서버에 파일 복사' : 'File 전송'}>
        <div 
          className="p-3 rounded-lg font-mono text-xs overflow-x-auto"
          style={{ background: '#0F172A', color: '#22d3ee' }}
        >
          {SCRIPTS[asset.type as keyof typeof SCRIPTS].scp(asset.ip)}
        </div>
      </GuideStep>

      {/* 안내 스텝 3: 스크립트 실행 */}
      <GuideStep num={3} title="스크립트 실행 (관리자 권한)">
        <div 
          className="relative p-3 rounded-lg font-mono text-xs overflow-x-auto"
          style={{ background: '#0F172A', color: '#60a5fa' }}
        >
          {script.cmd}
          
          {/* 복사 버튼 */}
          <button 
            onClick={handleCopy}
            className="absolute right-2 top-2 p-1.5 rounded hover:bg-slate-700 transition-colors"
            style={{ color: '#3b82f6' }}
          >
            {copied ? (
              <CheckCircle className="h-4 w-4 text-green-500" />
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"/>
              </svg>
            )}
          </button>
        </div>
      </GuideStep>

      {/* 안내 스텝 4: 결과 파일 확인 */}
      <GuideStep num={4} title="결과 파일 확인">
        <div 
          className="flex items-center gap-2 text-sm text-slate-400"
          style={{ padding: '6px', borderRadius: '4px', background: '#1E293B' }}
        >
          <CheckCircle 
            className="h-4 w-4 text-green-500 flex-shrink-0 mt-0.5" 
            style={{ color: '#22c55e' }}
          />
          실행 완료 후 
          <code 
            className="ml-1 px-1 py-0.5 rounded"
            style={{ fontFamily: 'monospace', background: '#334155', color: '#22d3ee' }}
          >
            {script.output}
          </code>
          파일이 생성됩니다
        </div>
      </GuideStep>

      {/* 다음 단계 버튼 */}
      <button 
        onClick={onNext}
        className="w-full mt-6 rounded-lg bg-cyan-600 hover:bg-cyan-500 px-4 py-3 text-sm font-medium text-white transition-colors flex items-center justify-center gap-2"
      >
        스크립트 실행 완료 · 결과 파일 업로드로 이동 
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M9 18l6-6-6-6"/>
        </svg>
      </button>
    </div>
  );
}

function GuideStep({ num, title, children }: { num: number; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <div 
        className="flex h-5 w-5 items-center justify-center rounded-full text-xs font-medium flex-shrink-0 mt-0.5"
        style={{ background: 'rgba(14, 165, 233, 0.2)', color: '#0ea5e9' }}
      >
        {num}
      </div>
      <div className="flex-1">
        <div className="text-sm font-medium text-white mb-2">{title}</div>
        {children}
      </div>
    </div>
  );
}
