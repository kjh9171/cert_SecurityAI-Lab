'use client';

import { useState, useCallback } from 'react';
import { Upload, CheckCircle, Shield, Info } from 'lucide-react';

interface StepFileUploadProps {
  outputFileName: string;
  allowedExtensions: string[];
  onUpload: (file: File) => void;
}

export default function StepFileUpload({ outputFileName, allowedExtensions, onUpload }: StepFileUploadProps) {
  const [dragging, setDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) setFile(f);
  }, []);

  const handleClick = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = allowedExtensions.join(',');
    input.onchange = (e: any) => {
      const f = e.target?.files?.[0];
      if (f) setFile(f);
    };
    input.click();
  };

  return (
    <div style={{
      background: 'var(--color-background-primary, #0f172a)',
      border: '0.5px solid var(--color-border-tertiary, #1e293b)',
      borderRadius: 'var(--border-radius-lg, 12px)',
      padding: '18px',
    }}>
      <h2 style={{ fontSize: '13px', fontWeight: 500, color: '#fff', margin: '0 0 4px' }}>결과 파일 업로드</h2>
      <p style={{ fontSize: '11px', color: 'var(--color-text-secondary, #94a3b8)', marginBottom: '18px' }}>
        스크립트 실행 후 생성된{' '}
        <code style={{ fontFamily: 'var(--font-mono, monospace)', background: 'var(--color-background-tertiary, #1e293b)', padding: '1px 4px', borderRadius: '3px', color: '#22d3ee', fontSize: '10px' }}>
          {outputFileName}
        </code>
        {' '}파일을 업로드하세요
      </p>

      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={handleClick}
        style={{
          border: `2px dashed ${dragging ? 'var(--color-border-info, #22d3ee)' : 'var(--color-border-tertiary, #334155)'}`,
          borderRadius: '12px', padding: '32px', textAlign: 'center',
          cursor: 'pointer', transition: 'all 0.2s',
          background: dragging ? 'rgba(34,211,238,0.05)' : 'transparent',
        }}
      >
        {file ? (
          <div>
            <CheckCircle className="h-6 w-6 text-green-500 mx-auto mb-2" />
            <div className="font-medium text-sm text-white mb-1">{file.name}</div>
            <div className="text-xs text-slate-400">파일이 선택되었습니다</div>
          </div>
        ) : (
          <div>
            <Upload className="h-6 w-6 text-slate-500 mx-auto mb-2" />
            <div style={{ fontWeight: 500, fontSize: '12px', color: '#fff', marginBottom: '6px' }}>
              파일을 드래그하거나 클릭하여 선택
            </div>
            <div style={{ fontSize: '10px', color: 'var(--color-text-secondary, #94a3b8)' }}>
              지원 형식: {allowedExtensions.join(', ')} · 최대 20MB
            </div>
          </div>
        )}
      </div>

      <div style={{
        marginTop: '12px', display: 'flex', alignItems: 'center', gap: '6px',
        fontSize: '10px', color: 'var(--color-text-secondary, #94a3b8)',
        padding: '8px', borderRadius: '6px',
        background: 'var(--color-background-tertiary, rgba(30,41,59,0.5))',
      }}>
        <Info size={12} style={{ color: 'var(--color-text-info, #22d3ee)', flexShrink: 0 }} />
        업로드된 파일은 분석 완료 즉시 파기됩니다. 전송은 TLS 1.3으로 암호화됩니다.
      </div>

      <button
        onClick={() => file && onUpload(file)}
        disabled={!file}
        style={{
          marginTop: '14px', width: '100%', padding: '10px',
          border: '0.5px solid var(--color-border-info, #22d3ee)',
          borderRadius: '6px',
          background: file ? 'var(--color-background-info, rgba(34,211,238,0.1))' : 'transparent',
          color: file ? 'var(--color-text-info, #22d3ee)' : 'var(--color-text-tertiary, #64748b)',
          cursor: file ? 'pointer' : 'not-allowed',
          fontWeight: 500, fontSize: '13px',
        }}
      >
        AI 분석 시작
      </button>
    </div>
  );
}
