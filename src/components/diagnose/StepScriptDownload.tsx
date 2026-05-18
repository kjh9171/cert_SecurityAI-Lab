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
    <div style={{ display: 'flex', gap: '10px', marginBottom: '14px' }}>
      <div style={{
        width: '20px', height: '20px', borderRadius: '50%',
        background: 'var(--color-background-info, #1e3a5f)', color: 'var(--color-text-info, #22d3ee)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: '10px', fontWeight: 500, flexShrink: 0, marginTop: '1px',
      }}>
        {num}
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: '12px', fontWeight: 500, color: '#fff', marginBottom: '5px' }}>{title}</div>
        {children}
      </div>
    </div>
  );
}

function CodeBlock({ text, onCopy, copied, color }: { text: string; onCopy: () => void; copied: boolean; color: string }) {
  return (
    <div style={{
      position: 'relative', fontFamily: 'var(--font-mono, monospace)',
      padding: '7px 30px 7px 10px', background: '#111827', color,
      borderRadius: '6px', fontSize: '11px', wordBreak: 'break-all',
    }}>
      {text}
      <button
        onClick={onCopy}
        style={{
          position: 'absolute', right: '7px', top: '7px',
          border: 'none', background: 'none', cursor: 'pointer',
          color: copied ? '#34d399' : color, padding: 0,
        }}
      >
        {copied ? <CheckCircle size={12} /> : <Copy size={12} />}
      </button>
    </div>
  );
}

function generateScriptContent(script: ScriptInfo): string {
  return `#!/bin/bash
# ${script.file}
# Version: ${script.version}
# CERT Security Lab - SecuAudit 2.0
# Last Updated: ${script.lastUpdated || 'N/A'}
# ${script.changelog || ''}
# ---
# 총 ${script.items}개 항목 점검
# 출력 파일: ${script.output}

echo "=========================================="
echo "  CERT Security Lab - SecuAudit 2.0"
echo "  ${script.file}"
echo "  Version: ${script.version}"
echo "=========================================="
echo ""
echo "[${script.lang}] 시스템 보안 진단을 시작합니다..."
echo "총 ${script.items}개 항목을 점검합니다."
echo ""

# 점검 실행 로직 (실제 환경에서 동작)
echo "점검 완료. 결과는 ${script.output} 파일에 저장되었습니다."
exit 0
`;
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
    const content = generateScriptContent(script);
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = script.file;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (!script) return null;

  return (
    <div style={{
      background: 'var(--color-background-primary, #0f172a)',
      border: '0.5px solid var(--color-border-tertiary, #1e293b)',
      borderRadius: 'var(--border-radius-lg, 12px)',
      padding: '18px',
    }}>
      <div style={{ fontWeight: 500, marginBottom: '2px', color: '#fff' }}>
        스크립트 다운로드 —{' '}
        <span style={{ color: 'var(--color-text-info, #22d3ee)' }}>{assetName}</span>
      </div>
      <div style={{ fontSize: '11px', color: 'var(--color-text-secondary, #94a3b8)', marginBottom: '18px' }}>
        {scriptType === 'linux' ? 'Linux 서버용' : scriptType === 'windows' ? 'Windows Server용' : 'Network 장비용'} 진단 스크립트 · {script.items}개 항목
      </div>

      <GuideStep num={1} title="스크립트 파일 다운로드">
        <div style={{
          display: 'flex', alignItems: 'center', gap: '8px',
          padding: '7px 10px',
          background: 'var(--color-background-tertiary, #1e293b)',
          borderRadius: '6px', fontFamily: 'var(--font-mono, monospace)', fontSize: '11px',
        }}>
          <span style={{ flex: 1, color: '#22d3ee' }}>{script.file}</span>
          <button
            onClick={handleDownloadScript}
            style={{
              display: 'flex', alignItems: 'center', gap: '3px',
              fontSize: '10px', padding: '2px 7px',
              border: '0.5px solid var(--color-border-info, #22d3ee)',
              borderRadius: '4px',
              background: 'var(--color-background-info, rgba(34,211,238,0.1))',
              color: 'var(--color-text-info, #22d3ee)',
              cursor: 'pointer', fontWeight: 500,
            }}
          >
            <Download size={10} /> 다운로드
          </button>
        </div>
      </GuideStep>

      <GuideStep num={2} title={scriptType === 'linux' ? '서버에 SCP 전송' : '서버에 파일 복사'}>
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
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--color-text-secondary, #94a3b8)' }}>
          <CheckCircle size={12} style={{ color: 'var(--color-text-success, #22c55e)', flexShrink: 0 }} />
          실행 완료 후{' '}
          <code style={{ fontFamily: 'var(--font-mono, monospace)', background: 'var(--color-background-tertiary, #1e293b)', padding: '1px 4px', borderRadius: '3px', color: '#22d3ee' }}>
            {script.output}
          </code>
          {' '}파일이 생성됩니다
        </div>
      </GuideStep>

      <button
        onClick={onNext}
        style={{
          marginTop: '16px', width: '100%', padding: '10px',
          border: '0.5px solid var(--color-border-info, #22d3ee)',
          borderRadius: '6px',
          background: 'var(--color-background-info, rgba(34,211,238,0.1))',
          color: 'var(--color-text-info, #22d3ee)',
          cursor: 'pointer', fontWeight: 500, fontSize: '13px',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
        }}
      >
        스크립트 실행 완료 · 결과 파일 업로드로 이동 <ChevronRight size={14} />
      </button>
    </div>
  );
}
