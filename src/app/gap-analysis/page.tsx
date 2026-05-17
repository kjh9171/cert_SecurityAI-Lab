'use client';

import { useState } from 'react';
import { ArrowRight, CheckCircle, AlertTriangle, FileText } from 'lucide-react';

type StatusType = 'Y' | 'N' | 'NA';

interface ControlItem {
  id: string;
  controlArea: string;
  controlItem: string;
  status: StatusType;
  content?: string;
}

export default function GapAnalysisPage() {
  const [step, setStep] = useState(1); // 1: 입력, 2: 결과
  const [reportId, setReportId] = useState('');
  const [controlItems, setControlItems] = useState<ControlItem[]>([]);
  
  // Gap Analysis 기준 항목들 (ISO/IEC 27001 및 KISA ISMS-P)
  const defaultItems: ControlItem[] = [
    { id: '1', controlArea: '관리체계', controlItem: 'A.5.1 경영진의 참여', status: 'Y' },
    { id: '2', controlArea: '관리체계', controlItem: 'A.5.2 조직의 정책 및 책임', status: 'Y' },
    { id: '3', controlArea: '관리체계', controlItem: 'A.5.3 정보보호 교육', status: 'N' },
    { id: '4', controlArea: '관리체계', controlItem: 'A.5.4 정보보호 지침 및 절차', status: 'Y' },
    { id: '5', controlArea: '관리체계', controlItem: 'A.6.1 접근 통제', status: 'N' },
    { id: '6', controlArea: '관리체계', controlItem: 'A.6.2 정보자산의 식별', status: 'Y' },
    { id: '7', controlArea: '보호대책', controlItem: 'B.3.1 접근 제어', status: 'N' },
    { id: '8', controlArea: '보호대책', controlItem: 'B.3.2 로그 관리', status: 'Y' },
    { id: '9', controlArea: '보호대책', controlItem: 'B.4.1 물리적 보안', status: 'Y' },
    { id: '10', controlArea: '개인정보처리', controlItem: 'C.1.2 개인정보 처리 기준', status: 'N' },
  ];

  const handleStatusChange = (id: string, newStatus: StatusType) => {
    setControlItems(prev => prev.map(item => 
      item.id === id ? { ...item, status: newStatus } : item
    ));
  };

  const handleContentChange = (id: string, content: string) => {
    setControlItems(prev => prev.map(item =>
      item.id === id ? { ...item, content } : item
    ));
  };

  const executeAnalysis = async () => {
    try {
      const response = await fetch('/api/v1/gap-analysis/diagnose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: 'admin-user-001', // 실제 사용 시 인증 토큰 포함
          year: 2026,
          controlArea: '전체'
        })
      });

      const data = await response.json();
      
      if (data.success) {
        setReportId(data.reportId);
        setStep(2);
        
        // 결과 화면으로 이동
        setTimeout(() => window.scrollTo(0, 0), 100);
      }
    } catch (error) {
      console.error('Gap Analysis 실행 오류:', error);
      alert('분석 실행에 실패했습니다.');
    }
  };

  const downloadPdf = async () => {
    try {
      const response = await fetch(`/api/v1/gap-analysis/reports/${reportId}/pdf`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      if (response.ok) {
        window.open(response.url, '_blank');
      } else {
        alert('PDF 생성에 실패했습니다.');
      }
    } catch (error) {
      console.error('PDF 다운로드 오류:', error);
    }
  };

  const getStatusColor = (status: StatusType): string => {
    switch (status) {
      case 'Y': return 'bg-green-100 text-green-800';
      case 'N': return 'bg-red-100 text-red-800';
      case 'NA': return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: StatusType) => {
    switch (status) {
      case 'Y': return <CheckCircle className="w-4 h-4" />;
      case 'N': return <AlertTriangle className="w-4 h-4" />;
      case 'NA': return <FileText className="w-4 h-4" />;
    }
  };

  const getGapCount = () => {
    return controlItems.filter(item => item.status === 'N').length;
  };

  if (step === 1) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
        <div className="max-w-4xl mx-auto">
          {/* 헤더 */}
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-900 mb-2">ISMS-P Gap Analysis</h1>
            <p className="text-gray-600">정보보호관리체계 인증 기준 준수성 평가</p>
          </div>

          {/* 분석 범위 선택 */}
          <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <span className="w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm">1</span>
              분석 범위 설정
            </h2>
            
            <div className="grid grid-cols-3 gap-4 mb-6">
              <button className="px-4 py-2 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors font-medium">
                관리체계 (A)
              </button>
              <button className="px-4 py-2 bg-green-50 text-green-700 rounded-lg hover:bg-green-100 transition-colors font-medium">
                보호대책 (B)
              </button>
              <button className="px-4 py-2 bg-purple-50 text-purple-700 rounded-lg hover:bg-purple-100 transition-colors font-medium">
                개인정보처리 (C)
              </button>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <p className="text-sm text-blue-800">
                📋 ISO/IEC 27001 및 KISA ISMS-P 기준에 따라 {controlItems.length}개 통제 항목을 분석합니다.
              </p>
            </div>

            <button
              onClick={executeAnalysis}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold py-4 rounded-lg hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
            >
              Gap Analysis 실행 <ArrowRight className="w-5 h-5" />
            </button>
          </div>

          {/* 통제 항목 입력 */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <span className="w-8 h-8 bg-green-100 text-green-600 rounded-full flex items-center justify-center text-sm">2</span>
              통제 항목 현황 입력
            </h2>

            <div className="space-y-4 max-h-[500px] overflow-y-auto">
              {controlItems.map((item) => (
                <div key={item.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-3 mb-3">
                    <span className="font-mono text-sm bg-gray-100 px-2 py-1 rounded">{item.controlItem}</span>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(item.status)}`}>
                      {getStatusIcon(item.status)} {item.status === 'Y' ? '준수' : item.status === 'N' ? '비준수' : '적용 불가'}
                    </span>
                  </div>

                  <div className="flex gap-4">
                    <select
                      value={item.status}
                      onChange={(e) => handleStatusChange(item.id, e.target.value as StatusType)}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="Y">준수 (Y)</option>
                      <option value="N">비준수 (N)</option>
                      <option value="NA">적용 불가 (NA)</option>
                    </select>

                    <textarea
                      placeholder={item.status === 'N' ? '비준수 사유를 입력하세요...' : item.content || ''}
                      value={item.content || ''}
                      onChange={(e) => handleContentChange(item.id, e.target.value)}
                      disabled={item.status !== 'N'}
                      className={`flex-1 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                        item.status !== 'N' ? 'bg-gray-100 text-gray-400' : ''
                      }`}
                      rows={2}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 flex items-center justify-between">
              <div className="text-sm text-gray-600">
                <span className="text-green-600 font-semibold">{controlItems.filter(i => i.status === 'Y').length}</span>개 준수 | 
                <span className="text-red-600 font-semibold ml-2">{getGapCount()}</span>개 Gap
              </div>

              <button
                onClick={executeAnalysis}
                disabled={!getGapCount()}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Gap Analysis 실행
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Step 2: 결과 화면
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-6xl mx-auto">
        {/* 헤더 */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">ISMS-P Gap Analysis 결과</h1>
              <p className="text-gray-600">보고서 ID: {reportId}</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => window.location.href = `/gap-analysis/${reportId}/evidence`}
                className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
              >
                📁 증적자료 업로드
              </button>
              <button
                onClick={() => window.location.href = `/gap-analysis/action-plan/${reportId}`}
                className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
              >
                📝 개선 계획 관리
              </button>
              <button
                onClick={downloadPdf}
                className="bg-red-600 text-white px-6 py-2 rounded-lg hover:bg-red-700 transition-colors flex items-center gap-2"
              >
                📄 PDF 다운로드
              </button>
            </div>
          </div>
        </div>

        {/* 요약 카드 */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl shadow-lg p-6 text-center">
            <p className="text-sm text-gray-600 mb-2">준수 항목</p>
            <p className="text-3xl font-bold text-green-600">{controlItems.filter(i => i.status === 'Y').length}</p>
          </div>
          <div className="bg-white rounded-xl shadow-lg p-6 text-center">
            <p className="text-sm text-gray-600 mb-2">Gap 항목</p>
            <p className="text-3xl font-bold text-red-600">{getGapCount()}</p>
          </div>
          <div className="bg-white rounded-xl shadow-lg p-6 text-center">
            <p className="text-sm text-gray-600 mb-2">위험 점수</p>
            <p className="text-3xl font-bold text-orange-600">12.00</p>
          </div>
          <div className="bg-white rounded-xl shadow-lg p-6 text-center">
            <p className="text-sm text-gray-600 mb-2">개선 조치</p>
            <p className="text-3xl font-bold text-blue-600">{getGapCount()}</p>
          </div>
        </div>

        {/* Step 1: 흐름도 */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <span className="w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm">Step 1</span>
            현황 및 흐름 분석
          </h2>
          
          <div className="bg-gray-50 rounded-lg p-6 mb-4">
            <h3 className="font-semibold text-gray-700 mb-2">정보서비스 흐름도 (Mermaid)</h3>
            <pre className="text-xs bg-white p-4 rounded border overflow-x-auto">
{`flowchart TD
    subgraph Process["정보서비스 흐름"]
        A_5.1["A.5.1 경영진의 참여"]
        A_6.1["A.6.1 접근 통제"]
        B_3.1["B.3.1 접근 제어"]
        C_1.2["C.1.2 개인정보 처리 기준"]
    end`}
            </pre>
          </div>

          <div className="bg-gray-50 rounded-lg p-6">
            <h3 className="font-semibold text-gray-700 mb-2">개인정보 처리 흐름도 (Mermaid)</h3>
            <pre className="text-xs bg-white p-4 rounded border overflow-x-auto">
{`flowchart TD
    subgraph PDPA["개인정보 처리 흐름"]
        C_1.1["C.1.1 개인정보 수집"]
        C_1.2["C.1.2 개인정보 보유"]
        C_1.3["C.1.3 개인정보 이용"]
        C_1.4["C.1.4 개인정보 제공"]
    end`}
            </pre>
          </div>
        </div>

        {/* Step 2: 진단 결과 */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <span className="w-8 h-8 bg-green-100 text-green-600 rounded-full flex items-center justify-center text-sm">Step 2</span>
            인증 기준 대비 진단
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b-2 border-gray-300">
                  <th className="p-3 text-left text-sm font-semibold text-gray-700">통제 항목</th>
                  <th className="p-3 text-left text-sm font-semibold text-gray-700">현재 상태</th>
                  <th className="p-3 text-center text-sm font-semibold text-gray-700">평가</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {controlItems.map((item) => (
                  <tr key={item.id}>
                    <td className="p-3 text-sm">{item.controlItem}</td>
                    <td className="p-3 text-sm">{item.status === 'Y' ? '준수' : item.status === 'N' ? '비준수' : '적용 불가'}</td>
                    <td className="p-3 text-center">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(item.status)}`}>
                        {getStatusIcon(item.status)} {item.status === 'Y' ? 'Compliant' : item.status === 'N' ? 'Non-Compliant' : 'N/A'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Step 3: 위험 평가 */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <span className="w-8 h-8 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center text-sm">Step 3</span>
            위험 평가 결과
          </h2>

          <div className="grid grid-cols-4 gap-4 mb-6">
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <p className="text-xs text-gray-600 mb-1">CRITICAL</p>
              <p className="text-2xl font-bold text-red-600">0</p>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <p className="text-xs text-gray-600 mb-1">HIGH</p>
              <p className="text-2xl font-bold text-orange-600">{getGapCount()}</p>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <p className="text-xs text-gray-600 mb-1">MEDIUM</p>
              <p className="text-2xl font-bold text-yellow-600">0</p>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <p className="text-xs text-gray-600 mb-1">LOW</p>
              <p className="text-2xl font-bold text-green-600">0</p>
            </div>
          </div>

          <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
            <p className="text-sm text-orange-800">
              ⚠️ 총 {getGapCount()}개 Gap 항목 식별, 평균 위험 점수 12.00 (HIGH)
            </p>
          </div>
        </div>

        {/* Step 4: 개선 계획 */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <span className="w-8 h-8 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center text-sm">Step 4</span>
            개선 계획
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b-2 border-gray-300">
                  <th className="p-3 text-left text-sm font-semibold text-gray-700">ID</th>
                  <th className="p-3 text-left text-sm font-semibold text-gray-700">조치 항목</th>
                  <th className="p-3 text-left text-sm font-semibold text-gray-700">담당자</th>
                  <th className="p-3 text-center text-sm font-semibold text-gray-700">기한</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {controlItems.filter(i => i.status === 'N').map((item, index) => (
                  <tr key={item.id}>
                    <td className="p-3 text-sm font-mono">A-{String(index + 1).padStart(3, '0')}</td>
                    <td className="p-3 text-sm">{item.controlItem}</td>
                    <td className="p-3 text-sm">보안관리자</td>
                    <td className="p-3 text-center text-sm text-gray-600">+30 일</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-sm text-blue-800">
              💡 개선 계획: Gap 항목별로 정책 개정, 보안 장치 설치, 절차 문서 작성 등 구체적인 조치를 시행합니다.
            </p>
          </div>
        </div>

        {/* 결과 다운로드 */}
        <div className="mt-6 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl shadow-lg p-6 text-white">
          <h3 className="text-xl font-bold mb-2">📋 Gap Analysis 보고서 다운로드</h3>
          <p className="text-blue-100 mb-4">Step 1~4 결과를 포함한 통합 분석 보고서를 PDF 형식으로 다운로드하세요.</p>
          <button
            onClick={downloadPdf}
            className="bg-white text-blue-600 px-8 py-3 rounded-lg font-semibold hover:bg-blue-50 transition-colors"
          >
            PDF 다운로드
          </button>
        </div>
      </div>
    </div>
  );
}