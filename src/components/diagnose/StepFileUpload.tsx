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
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
      <h2 className="text-lg font-semibold text-white mb-1">결과 파일 업로드</h2>
      <p className="text-sm text-slate-400 mb-6">
        스크립트 실행 후 생성된{' '}
        <code className="px-1 py-0.5 rounded bg-slate-700 font-mono text-cyan-400 text-xs">{outputFileName}</code>{' '}
        파일을 업로드하세요
      </p>

      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={handleClick}
        className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
          dragging ? 'border-cyan-500 bg-cyan-950/20' : 'border-slate-700 hover:border-slate-600'
        }`}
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
            <div className="font-medium text-sm text-white mb-2">파일을 드래그하거나 클릭하여 선택</div>
            <div className="text-xs text-slate-400">지원 형식: {allowedExtensions.join(', ')} · 최대 20MB</div>
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center gap-2 text-xs text-slate-400 p-3 rounded-lg bg-slate-800/50">
        <Info size={12} className="text-cyan-400 shrink-0" />
        업로드된 파일은 분석 완료 즉시 파기됩니다. 전송은 TLS 1.3으로 암호화됩니다.
      </div>

      <button
        onClick={() => file && onUpload(file)}
        disabled={!file}
        className={`w-full mt-4 rounded-lg px-4 py-3 text-sm font-medium transition-colors ${
          file ? 'bg-cyan-600 hover:bg-cyan-500 text-white cursor-pointer' : 'bg-slate-800 text-slate-500 cursor-not-allowed'
        }`}
      >
        AI 분석 시작
      </button>
    </div>
  );
}
