'use client';

import { useState } from 'react';
import { Upload, CheckCircle, Info } from 'lucide-react';
import { ASSETS_DATA, SCRIPTS } from '@/data/mock-data';

interface StepFileUploadProps {
  assetId: string;
  onUpload: () => void;
}

export default function StepFileUpload({ assetId, onUpload }: StepFileUploadProps) {
  const [dragging, setDragging] = useState(false);
  const [file, setFile] = useState<string | null>(null);
  const asset = ASSETS_DATA.find(a => a.id === assetId);
  const script = asset ? SCRIPTS[asset.type as keyof typeof SCRIPTS] : null;

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const droppedName = e.dataTransfer.files[0]?.name || script?.output || 'audit_result.json';
    setFile(droppedName);
  };

  const handleClick = () => {
    if (!file) setFile(script?.output || 'audit_result.json');
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
      <h2 className="text-lg font-semibold text-white mb-1">결과 파일 업로드</h2>
      <p className="text-sm text-slate-400 mb-6">
        스크립트 실행 후 생성된 
        <code 
          className="ml-1 px-1 py-0.5 rounded"
          style={{ fontFamily: 'monospace', background: '#334155', color: '#22d3ee' }}
        >
          {script?.output || 'audit_result.json'}
        </code>
        파일을 업로드하세요
      </p>

      {/* 드래그 앤 드롭 업로드 영역 */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={handleClick}
        className={`border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-colors ${
          dragging 
            ? 'border-cyan-500 bg-cyan-950/20' 
            : 'border-slate-700 hover:border-slate-600'
        }`}
      >
        {file ? (
          // 파일 선택 완료 상태
          <div>
            <CheckCircle 
              className="h-8 w-8 text-green-500 mx-auto mb-3" 
              style={{ color: '#22c55e' }} 
            />
            <p className="font-medium text-white mb-1">{file}</p>
            <p className="text-sm text-slate-400">파일이 선택되었습니다</p>
          </div>
        ) : (
          // 파일 미선택 상태
          <div>
            <Upload 
              className="h-8 w-8 text-slate-500 mx-auto mb-3" 
              style={{ color: '#64748b' }} 
            />
            <p className="font-medium text-white mb-2">파일을 드래그하거나 클릭하여 선택</p>
            <p className="text-sm text-slate-400">지원 형식: .json · 최대 100MB</p>
          </div>
        )}
      </div>

      {/* 개인정보 보호 안내 */}
      <div 
        className="mt-4 flex items-center gap-2 text-sm text-slate-400 p-3 rounded-lg"
        style={{ background: '#1E293B' }}
      >
        <Info 
          className="h-4 w-4 text-cyan-400 flex-shrink-0 mt-0.5" 
          style={{ color: '#22d3ee' }} 
        />
        업로드된 파일은 분석 완료 즉시 파기됩니다. 전송은 TLS 1.3 으로 암호화됩니다.
      </div>

      {/* 분석 시작 버튼 */}
      <button
        onClick={onUpload}
        disabled={!file}
        className={`w-full mt-4 rounded-lg px-4 py-3 text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
          file 
            ? 'bg-cyan-600 hover:bg-cyan-500 text-white' 
            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
        }`}
      >
        {!file && <span className="text-xs">파일을 선택해주세요</span>}
        {file && 'AI 분석 시작'}
      </button>
    </div>
  );
}
