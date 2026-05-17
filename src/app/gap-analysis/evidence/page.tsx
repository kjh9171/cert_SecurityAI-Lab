'use client';

import { useState } from 'react';
import { Upload, FileText, CheckCircle, XCircle } from 'lucide-react';

interface EvidenceFile {
  id: string;
  name: string;
  size: number;
  uploadDate: string;
  status: 'uploading' | 'uploaded' | 'error';
}

export default async function EvidenceUploadPage({ params }: { params: { reportId: string } }) {
  const { reportId } = params;
  const [files, setFiles] = useState<EvidenceFile[]>([]);
  const [selectedGapItems, setSelectedGapItems] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles: EvidenceFile[] = Array.from(e.target.files).map((file) => ({
        id: Math.random().toString(36).substr(2, 9),
        name: file.name,
        size: file.size,
        uploadDate: new Date().toISOString(),
        status: 'uploading',
      }));

      setFiles(prev => [...prev, ...newFiles]);

      // Simulate upload
      setTimeout(() => {
        setFiles(prev => prev.map(f => 
          f.status === 'uploading' ? { ...f, status: 'uploaded' as const } : f
        ));
      }, 1500);
    }
  };

  const deleteFile = (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
  };

  const getGapItems = async () => {
    try {
      const response = await fetch(`/api/v1/gap-analysis/reports/${reportId}`);
      const data = await response.json();
      return data.gaps || [];
    } catch (error) {
      console.error('Error fetching gaps:', error);
      return [];
    }
  };

  const handleSelectGapItem = async (id: string, checked: boolean) => {
    setSelectedGapItems(prev => checked 
      ? [...prev, id] 
      : prev.filter(item => item !== id)
    );
  };

  const uploadEvidence = async () => {
    setUploading(true);
    try {
      const response = await fetch('/api/v1/gap-analysis/evidence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reportId,
          gapItemIds: selectedGapItems,
          evidenceFiles: files.filter(f => f.status === 'uploaded').map(f => f.name)
        })
      });

      if (response.ok) {
        alert('증적자료 업로드 완료!');
        setFiles([]);
        setSelectedGapItems([]);
      } else {
        alert('업로드 중 오류가 발생했습니다.');
      }
    } catch (error) {
      console.error('Upload error:', error);
      alert('네트워크 오류입니다.');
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
          <p className="text-gray-600">Gap Analysis 보고서: {reportId}</p>
        </div>

        {/* Gap 항목 선택 */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <span className="w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs">1</span>
            Gap 항목 선택
          </h2>

          {files.length > 0 && (
            <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-800">
              📄 업로드 가능한 증적자료: {files.filter(f => f.status === 'uploaded').length}개
            </div>
          )}

          <div className="space-y-2 max-h-[300px] overflow-y-auto">
            {files.length > 0 && (
              <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg text-sm">
                <input
                  type="checkbox"
                  id="selectAll"
                  checked={selectedGapItems.length === files.length}
                  onChange={(e) => {
                    if (e.target.checked) setSelectedGapItems(files.map(f => f.id));
                    else setSelectedGapItems([]);
                  }}
                />
                <label htmlFor="selectAll" className="cursor-pointer">모두 선택</label>
              </div>
            )}

            {files.length === 0 && (
              <p className="text-sm text-gray-500 italic">Gap 항목을 업로드할 증적자료와 연결하세요.</p>
            )}

            {files.map((file) => (
              <div key={file.id} className={`flex items-center gap-3 p-3 rounded-lg border ${selectedGapItems.includes(file.id) ? 'bg-blue-50 border-blue-200' : 'bg-white border-gray-200'}`}>
                <input
                  type="checkbox"
                  checked={selectedGapItems.includes(file.id)}
                  onChange={(e) => handleSelectGapItem(file.id, e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                />
                <FileText className="w-4 h-4 text-gray-500" />
                <span className="flex-1 truncate">{file.name}</span>
                <span className="text-sm text-gray-500">
                  {(file.size / 1024).toFixed(1)}KB
                </span>
                {file.status === 'uploaded' && (
                  <CheckCircle className="w-4 h-4 text-green-600" />
                )}
              </div>
            ))}
          </div>

          <label className="mt-4 block w-full bg-blue-50 border-2 border-dashed border-blue-300 rounded-lg p-6 text-center cursor-pointer hover:bg-blue-100 transition-colors">
            <Upload className="w-8 h-8 text-blue-600 mx-auto mb-2" />
            <span className="text-sm text-blue-700 font-medium block">증적자료 선택</span>
            <span className="text-xs text-blue-500 mt-1 block">PDF, PNG, JPG 파일만 가능</span>
            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg"
              multiple
              onChange={handleFileSelect}
              className="hidden"
            />
          </label>
        </div>

        {/* 업로드 버튼 */}
        <div className="flex gap-4">
          <button
            onClick={uploadEvidence}
            disabled={files.length === 0 || uploading}
            className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold py-3 rounded-lg hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {uploading ? '업로드 중...' : (
              <>
                <Upload className="w-5 h-5" /> 증적자료 업로드
              </>
            )}
          </button>

          {files.length > 0 && (
            <button
              onClick={() => setFiles([])}
              className="px-6 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium"
            >
              파일 삭제
            </button>
          )}
        </div>

        {/* 설명 */}
        <div className="mt-6 bg-white rounded-xl shadow-lg p-6">
          <h3 className="font-semibold text-gray-800 mb-2">증적자료란?</h3>
          <p className="text-sm text-gray-600 mb-4">
            Gap 항목을 개선하기 위해 수행한 조치에 대한 증빙 자료입니다. 예를 들어:
          </p>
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
