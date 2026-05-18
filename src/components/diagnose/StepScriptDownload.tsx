'use client';

import { useState } from 'react';
import { Download, CheckCircle, Copy, ChevronRight } from 'lucide-react';
import type { AssetType, AssetTag, ScriptInfo } from '@/types/diagnose';

interface StepScriptDownloadProps {
  selectedAssetType: AssetType;
  selectedOsType: string;
  scriptType: AssetTag;
  script: ScriptInfo | null;
  assetName: string;
  onNext: () => void;
}

function GuideStep({ num, title, children }: { num: number; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3 mb-4">
      <div className="flex h-5 w-5 items-center justify-center rounded-full text-xs font-medium shrink-0 mt-0.5 bg-cyan-900/30 text-cyan-400">
        {num}
      </div>
      <div className="flex-1">
        <div className="text-sm font-medium text-white mb-2">{title}</div>
        {children}
      </div>
    </div>
  );
}

function CodeBlock({ text, onCopy, copied, color }: { text: string; onCopy: () => void; copied: boolean; color: string }) {
  return (
    <div className="relative p-3 rounded-lg font-mono text-xs overflow-x-auto bg-slate-950" style={{ color }}>
      {text}
      <button
        onClick={onCopy}
        className="absolute right-2 top-2 p-1.5 rounded hover:bg-slate-700 transition-colors"
        style={{ color: copied ? '#22c55e' : color }}
      >
        {copied ? <CheckCircle className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
      </button>
    </div>
  );
}

export default function StepScriptDownload({
  selectedAssetType,
  selectedOsType,
  scriptType,
  script,
  assetName,
  onNext,
}: StepScriptDownloadProps) {
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  const handleCopyCmd = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCmd(id);
    setTimeout(() => setCopiedCmd(null), 1500);
  };

  const handleDownloadScript = () => {
    if (!script) return;
    const blob = new Blob([`#!/bin/bash\n# ${script.file}\n# Version: ${script.version}\n# CERT Security Lab - SecuAudit 2.0`], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = script.file;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!script) return null;

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
      <div className="font-medium text-white mb-1">
        스크립트 다운로드 — <span className="text-cyan-400">{assetName}</span>
      </div>
      <p className="text-xs text-slate-400 mb-5">
        {scriptType === 'linux' ? 'Linux 서버용' : scriptType === 'windows' ? 'Windows Server용' : 'Network 장비용'} 진단 스크립트 · {script.items}개 항목
      </p>

      <GuideStep num={1} title="스크립트 파일 다운로드">
        <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-800">
          <span className="text-xs flex-1 font-mono text-cyan-400">{script.file}</span>
          <button
            onClick={handleDownloadScript}
            className="flex items-center gap-1.5 rounded border border-cyan-700 bg-cyan-900/30 px-2 py-1 text-xs font-medium text-cyan-400 hover:bg-cyan-900/50 transition-colors"
          >
            <Download className="h-3 w-3" /> 다운로드
          </button>
        </div>
      </GuideStep>

      <GuideStep num={2} title={scriptType === 'linux' ? '서버에 SCP 전송' : scriptType === 'windows' ? '서버에 파일 복사' : 'File 전송'}>
        <CodeBlock
          text={script.scp('192.168.1.100')}
          onCopy={() => handleCopyCmd(script.scp('192.168.1.100'), 'scp')}
          copied={copiedCmd === 'scp'}
          color="#34d399"
        />
      </GuideStep>

      <GuideStep num={3} title="스크립트 실행 (관리자 권한)">
        <CodeBlock
          text={script.cmd}
          onCopy={() => handleCopyCmd(script.cmd, 'cmd')}
          copied={copiedCmd === 'cmd'}
          color="#60a5fa"
        />
      </GuideStep>

      <GuideStep num={4} title="결과 파일 확인">
        <div className="flex items-center gap-2 text-xs text-slate-400 p-3 rounded-lg bg-slate-800">
          <CheckCircle className="h-4 w-4 text-green-500 shrink-0" />
          실행 완료 후{' '}
          <code className="px-1 py-0.5 rounded bg-slate-700 font-mono text-cyan-400">{script.output}</code>
          {' '}파일이 생성됩니다
        </div>
      </GuideStep>

      <button
        onClick={onNext}
        className="w-full mt-5 rounded-lg bg-cyan-600 hover:bg-cyan-500 px-4 py-3 text-sm font-medium text-white transition-colors flex items-center justify-center gap-2"
      >
        스크립트 실행 완료 · 결과 파일 업로드로 이동 <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}
