'use client';

import { useState, useRef } from 'react';
import { Upload, FileText, CheckCircle, XCircle } from 'lucide-react';

interface EvidenceFile {
  id: string;
  name: string;
  size: number;
  type: string;
  uploadDate: string;
  status: 'pending' | 'uploading' | 'uploaded' | 'error';
  uploadUrl?: string;
  fileKey?: string;
  file?: File;
}

export default function EvidenceUploadPage({ params }: { params: { reportId: string } }) {
  const { reportId } = params;
  const [files, setFiles] = useState<EvidenceFile[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles: EvidenceFile[] = Array.from(e.target.files).map((file) => ({
        id: Math.random().toString(36).substr(2, 9),
        name: file.name,
        size: file.size,
        type: file.type,
        uploadDate: new Date().toISOString(),
        status: 'pending',
        file: file,
      }));

      setFiles(prev => [...prev, ...newFiles]);
    }
  };

  const deleteFile = (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
    setSelectedFiles(prev => prev.filter(fid => fid !== id));
  };

  const handleSelectFile = (id: string, checked: boolean) => {
    setSelectedFiles(prev => checked 
      ? [...prev, id] 
      : prev.filter(fid => fid !== id)
    );
  };

  const uploadEvidence = async () => {
    const filesToUpload = files.filter(f => selectedFiles.includes(f.id) && f.file);
    if (filesToUpload.length === 0) return;

    setUploading(true);

    try {
      // 1. Presigned URLs 요청
      const response = await fetch('/api/v1/gap-analysis/evidence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reportId,
          files: filesToUpload.map(f => ({ name: f.name, type: f.type, size: f.size })),
        }),
      });

      const data = await response.json();
      
      if (!data.success) {
        alert('업로드 URL 생성에 실패했습니다.');
        return;
      }

      // 2. 각 파일을 S3 에 직접 업로드
      const uploadResults = await Promise.all(
        data.uploadUrls.map(async (upload: { fileName: string; uploadUrl: string; fileKey: string }) => {
          const fileObj = filesToUpload.find(f => f.name === upload.fileName);
          if (!fileObj || !fileObj.file) return { success: false, fileName: upload.fileName };

          try {
            const uploadResponse = await fetch(upload.uploadUrl, {
              method: 'PUT',
              headers: { 'Content-Type': fileObj.type },
              body: fileObj.file,
            });

            if (uploadResponse.ok) {
              setFiles(prev => prev.map(f => 
                f.name === upload.fileName ? { ...f, status: 'uploaded' as const, fileKey: upload.fileKey } : f
              ));
              return { success: true, fileName: upload.fileName };
            } else {
              setFiles(prev => prev.map(f => 
                f.name === upload.fileName ? { ...f, status: 'error' as const } : f
              ));
              return { success: false, fileName: upload.fileName };
            }
          } catch (error) {
            setFiles(prev => prev.map(f => 
              f.name === upload.fileName ? { ...f, status: 'error' as const } : f
            ));
            return { success: false, fileName: upload.fileName };
          }
        })
      );

      const successCount = uploadResults.filter((r: { success: boolean }) => r.success).length;
      alert(`${successCount}개 파일 업로드 완료!`);

    } catch (error) {
      console.error('Upload error:', error);
      alert('업로드 중 오류가 발생했습니다.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-4xl mx-auto">
        {/* 헤더 */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">증적자료 업로드</h1>
          <p className="text-gray-600">보고서 ID: {reportId}</p>
        </div>

        {/* 파일 선택 영역 */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <span className="w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs">1</span>
            파일 선택
          </h2>

          <label className="block w-full bg-blue-50 border-2 border-dashed border-blue-300 rounded-lg p-8 text-center cursor-pointer hover:bg-blue-100 transition-colors">
            <Upload className="w-10 h-10 text-blue-600 mx-auto mb-3" />
            <span className="text-base text-blue-700 font-medium block">클릭하여 파일 선택</span>
            <span className="text-sm text-blue-500 mt-1 block">PDF, PNG, JPG 파일 지원 (최대 10MB)</span>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg"
              multiple
              onChange={handleFileSelect}
              className="hidden"
            />
          </label>
        </div>

        {/* 파일 목록 */}
        {files.length > 0 && (
          <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <span className="w-6 h-6 bg-green-100 text-green-600 rounded-full flex items-center justify-center text-xs">2</span>
              업로드할 파일 선택
            </h2>

            <div className="space-y-3 max-h-[400px] overflow-y-auto">
              {files.map((file) => (
                <div key={file.id} className={`flex items-center gap-3 p-4 rounded-lg border ${selectedFiles.includes(file.id) ? 'bg-blue-50 border-blue-200' : 'bg-white border-gray-200'}`}>
                  <input
                    type="checkbox"
                    checked={selectedFiles.includes(file.id)}
                    onChange={(e) => handleSelectFile(file.id, e.target.checked)}
                    className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
                  />
                  <FileText className="w-5 h-5 text-gray-500" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{file.name}</p>
                    <p className="text-xs text-gray-500">{(file.size / 1024).toFixed(1)}KB</p>
                  </div>
                  {file.status === 'uploaded' && (
                    <CheckCircle className="w-5 h-5 text-green-600" />
                  )}
                  {file.status === 'error' && (
                    <XCircle className="w-5 h-5 text-red-600" />
                  )}
                  <button
                    onClick={() => deleteFile(file.id)}
                    className="p-1 text-gray-400 hover:text-red-600"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 업로드 버튼 */}
        <div className="flex gap-4">
          <button
            onClick={uploadEvidence}
            disabled={selectedFiles.length === 0 || uploading}
            className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold py-4 rounded-lg hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {uploading ? (
              <>
                <span className="animate-spin">⏳</span> 업로드 중...
              </>
            ) : (
              <>
                <Upload className="w-5 h-5" /> {selectedFiles.length}개 파일 업로드
              </>
            )}
          </button>
        </div>

        {/* 안내 */}
        <div className="mt-6 bg-white rounded-xl shadow-lg p-6">
          <h3 className="font-semibold text-gray-800 mb-2">💡 증적자료 안내</h3>
          <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
            <li>정책 개정 문서 (A.5.2)</li>
            <li>보안 교육 이수 내역 (A.5.3)</li>
            <li>접근 통제 설정 화면 캡처 (A.6.1)</li>
            <li>개인정보 처리방침 문서 (C.1.2)</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

