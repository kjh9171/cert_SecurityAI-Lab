'use client';

import { useCallback } from 'react';
import { Upload, CheckCircle, Shield } from 'lucide-react';
import type { AssetType, AssetTypeOption, OsOption } from '@/types/diagnose';

interface StepFileUploadProps {
  selectedAssetType: AssetType;
  selectedOsType: string;
  file: File | null;
  dragActive: boolean;
  error: string;
  allowedExtensions: string[];
  outputFileName: string;
  osOptions: OsOption[];
  assetTypeOptions: AssetTypeOption[];
  onAssetTypeChange: (type: AssetType) => void;
  onOsTypeChange: (osType: string) => void;
  onFileChange: (file: File | null) => void;
  onDragStateChange: (active: boolean) => void;
  onUpload: () => void;
}

export default function StepFileUpload({
  selectedAssetType,
  selectedOsType,
  file,
  dragActive,
  error,
  allowedExtensions,
  outputFileName,
  osOptions,
  assetTypeOptions,
  onAssetTypeChange,
  onOsTypeChange,
  onFileChange,
  onDragStateChange,
  onUpload,
}: StepFileUploadProps) {
  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') onDragStateChange(true);
    else if (e.type === 'dragleave') onDragStateChange(false);
  }, [onDragStateChange]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onDragStateChange(false);
    const files = e.dataTransfer.files;
    if (files && files[0]) {
      const uploadedFile = files[0];
      const ext = '.' + uploadedFile.name.split('.').pop()?.toLowerCase();
      if (!allowedExtensions.includes(ext)) return;
      if (uploadedFile.size > 20 * 1024 * 1024) return;
      onFileChange(uploadedFile);
    }
  }, [allowedExtensions, onFileChange, onDragStateChange]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const uploadedFile = e.target.files[0];
      if (uploadedFile.size > 20 * 1024 * 1024) return;
      onFileChange(uploadedFile);
    }
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
      <h2 className="text-lg font-semibold text-white mb-1">결과 파일 업로드</h2>
      <p className="text-sm text-slate-400 mb-6">
        스크립트 실행 후 생성된 <code className="px-1 py-0.5 rounded bg-slate-700 font-mono text-cyan-400">{outputFileName}</code> 파일을 업로드하세요
      </p>

      <div className="mb-6 p-4 rounded-lg bg-slate-800/50 border border-slate-700">
        <h3 className="text-sm font-medium text-slate-300 mb-3">자산 유형 확인</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {assetTypeOptions.map((asset) => (
            <button
              key={asset.value}
              onClick={() => {
                onAssetTypeChange(asset.value);
                if (asset.osOptions.length > 0) {
                  onOsTypeChange(asset.osOptions[0].value);
                }
              }}
              className={`flex flex-col items-center p-3 rounded-lg border transition-all text-xs ${
                selectedAssetType === asset.value
                  ? 'border-cyan-500 bg-cyan-950/30 text-cyan-400'
                  : 'border-slate-700 bg-slate-800/30 text-slate-400 hover:border-slate-600'
              }`}
            >
              <div className="mb-1">{asset.icon}</div>
              <span className="font-medium">{asset.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mb-6">
        <label className="text-sm font-medium text-slate-300 mb-2 block">OS 유형</label>
        <select
          value={selectedOsType}
          onChange={(e) => onOsTypeChange(e.target.value)}
          className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white focus:border-cyan-500 focus:outline-none"
        >
          {osOptions.map((os) => (
            <option key={os.value} value={os.value}>{os.label}</option>
          ))}
        </select>
        <p className="mt-2 text-xs text-slate-500">허용 확장자: {allowedExtensions.join(', ')}</p>
      </div>

      <div
        className={`relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-12 transition-colors ${
          dragActive ? 'border-cyan-500 bg-cyan-950/20' : 'border-slate-700 hover:border-slate-600'
        }`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        {file ? (
          <div className="text-center">
            <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-3" />
            <p className="font-medium text-white mb-1">{file.name}</p>
            <p className="text-sm text-slate-400">{(file.size / 1024).toFixed(1)} KB · 파일이 선택되었습니다</p>
          </div>
        ) : (
          <div className="text-center">
            <Upload className="h-12 w-12 text-slate-500 mx-auto mb-3" />
            <p className="font-medium text-white mb-2">파일을 드래그하거나 클릭하여 선택</p>
            <p className="text-sm text-slate-400">지원 형식: {allowedExtensions.join(', ')} (최대 20MB)</p>
          </div>
        )}
        <input
          type="file"
          accept={allowedExtensions.join(',')}
          onChange={handleFileChange}
          className="absolute inset-0 cursor-pointer opacity-0"
        />
      </div>

      <div className="mt-4 flex items-center gap-2 text-sm text-slate-400 p-3 rounded-lg bg-slate-800/50">
        <Shield className="h-4 w-4 text-cyan-400 flex-shrink-0" />
        업로드된 파일은 분석 완료 즉시 파기됩니다. 전송은 TLS 1.3으로 암호화됩니다.
      </div>

      {error && (
        <div className="mt-4 rounded-lg bg-red-950/30 border border-red-900 p-4">
          <p className="text-sm text-red-400">{error}</p>
        </div>
      )}

      <button
        onClick={onUpload}
        disabled={!file}
        className={`w-full mt-4 rounded-lg px-4 py-3 text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
          file ? 'bg-cyan-600 hover:bg-cyan-500 text-white' : 'bg-slate-800 text-slate-500 cursor-not-allowed'
        }`}
      >
        {file ? 'AI 분석 시작' : '파일을 선택해주세요'}
      </button>
    </div>
  );
}
