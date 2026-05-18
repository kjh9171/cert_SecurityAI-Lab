'use client';

import { useState } from 'react';
import { Download, CheckCircle, RefreshCw, Copy, ChevronRight } from 'lucide-react';
import { SCRIPTS } from '@/data/mock-data';
import type { AssetType, AssetTag, ScriptInfo } from '@/types/diagnose';

interface StepScriptDownloadProps {
  selectedAssetType: AssetType;
  selectedOsType: string;
  scriptType: AssetTag;
  script: ScriptInfo | null;
  getAssetTypeLabel: (type: string) => string;
  getOsTypeLabel: (type: string) => string;
  onNext: () => void;
}

const ASSET_TYPE_LABELS: Record<string, string> = {
  'SERVER_UNIX': 'UNIX 서버', 'SERVER_WINDOWS': 'Windows 서버',
  'WORKSTATION': 'PC/워크스테이션', 'NETWORK_DEVICE': '네트워크 장비',
  'SECURITY_DEVICE': '보안장비', 'CLOUD_AWS': 'AWS 클라우드',
  'CLOUD_AZURE': 'Azure 클라우드', 'CLOUD_GCP': 'GCP 클라우드',
};

export default function StepScriptDownload({
  selectedAssetType,
  selectedOsType,
  scriptType,
  script,
  getAssetTypeLabel,
  getOsTypeLabel,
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
      <div className="flex items-start justify-between mb-6">
        <div>
          <h2 className="text-lg font-semibold text-white mb-1">
            스크립트 다운로드 — {getAssetTypeLabel(selectedAssetType)}
          </h2>
          <p className="text-sm text-slate-400">
            {getOsTypeLabel(selectedOsType)}용 진단 스크립트 · {script.items}개 항목
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-2 py-1 rounded text-xs font-medium bg-cyan-900/30 text-cyan-400">
            v{script.version}
          </span>
          <span className="text-xs text-slate-500">{script.lastUpdated}</span>
        </div>
      </div>

      <div className="mb-6 p-3 rounded-lg bg-cyan-900/20 border border-cyan-800/50">
        <div className="flex items-start gap-2">
          <RefreshCw className="h-4 w-4 text-cyan-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-cyan-300">최신 버전이 준비되었습니다</p>
            <p className="text-xs text-slate-400 mt-1">{script.changelog}</p>
          </div>
        </div>
      </div>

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

      <GuideStep num={2} title={scriptType === 'linux' ? 'SCP 로 서버에 전송' : scriptType === 'windows' ? '서버에 파일 복사' : 'File 전송'}>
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
        <div className="flex items-center gap-2 text-sm text-slate-400 p-3 rounded-lg bg-slate-800">
          <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0" />
          실행 완료 후 <code className="px-1 py-0.5 rounded bg-slate-700 font-mono text-cyan-400">{script.output}</code> 파일이 생성됩니다
        </div>
      </GuideStep>

      <div className="mt-6 border-t border-slate-800 pt-4">
        <details className="text-sm text-slate-400">
          <summary className="cursor-pointer hover:text-white transition-colors flex items-center gap-2">
            버전 히스토리
          </summary>
          <div className="mt-3 space-y-2">
            {script.versionHistory?.map((v: any) => (
              <div key={v.version} className="p-3 rounded-lg bg-slate-800/50 border border-slate-700">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium text-cyan-400">v{v.version}</span>
                  <span className="text-xs text-slate-500">{v.date}</span>
                </div>
                <p className="text-xs text-slate-400">{v.changes}</p>
              </div>
            ))}
          </div>
        </details>
      </div>

      <button
        onClick={onNext}
        className="w-full mt-6 rounded-lg bg-cyan-600 hover:bg-cyan-500 px-4 py-3 text-sm font-medium text-white transition-colors flex items-center justify-center gap-2"
      >
        스크립트 실행 완료 · 결과 파일 업로드로 이동
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}

function GuideStep({ num, title, children }: { num: number; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3 mb-4">
      <div className="flex h-5 w-5 items-center justify-center rounded-full text-xs font-medium flex-shrink-0 mt-0.5 bg-cyan-900/30 text-cyan-400">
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
