'use client';

import { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { Card } from '@/app/(app)/ui/Card';
import { Button } from '@/app/(app)/ui/Button';
import { Badge } from '@/app/(app)/ui/Badge';
import Link from 'next/link';
import { generateReportHtml } from '@/app/(app)/reports/reportHtmlTemplate';

interface ScanUpload {
  id: string;
  fileName: string;
  originalName: string;
  status: string;
  score: number | null;
  critical: number;
  high: number;
  medium: number;
  low: number;
  findings: unknown[];
  assetId: string | null;
  createdAt: string;
}

interface ReportEditorState {
  title: string;
  startDate: string;
  endDate: string;
  officer: string;
  manager: string;
  director: string;
  highOk: string;
  highNok: string;
  midOk: string;
  midNok: string;
  lowOk: string;
  lowNok: string;
  diskRoot: string;
  diskHome: string;
  diskBoot: string;
}

const defaultEditorState: ReportEditorState = {
  title: '서버(UNIX) 보안점검 결과 보고서',
  startDate: new Date().toISOString().split('T')[0],
  endDate: new Date().toISOString().split('T')[0],
  officer: '',
  manager: '',
  director: '',
  highOk: '0',
  highNok: '0',
  midOk: '0',
  midNok: '0',
  lowOk: '0',
  lowNok: '0',
  diskRoot: '0',
  diskHome: '0',
  diskBoot: '0',
};

export default function UnifiedReportPage() {
  const [scans, setScans] = useState<ScanUpload[]>([]);
  const [selectedScan, setSelectedScan] = useState<ScanUpload | null>(null);
  const [loading, setLoading] = useState(true);
  const [editorState, setEditorState] = useState<ReportEditorState>(defaultEditorState);
  const [previewContent, setPreviewContent] = useState<string>('');
  const [generating, setGenerating] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadScans();
  }, []);

  const loadScans = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/scan');
      if (res.ok) {
        const data = await res.json();
        setScans(data.scans || []);
      }
    } catch {
      console.error('Failed to load scans');
    }
    setLoading(false);
  };

   const handleScanSelect = async (scan: ScanUpload) => {
     setSelectedScan(scan);

     // Compute new editor state eagerly so updatePreview gets fresh data
     const scanDate = scan.createdAt ? new Date(scan.createdAt) : new Date();
     const startDate = scanDate.toISOString().split('T')[0];
     const endDate = scanDate.toISOString().split('T')[0];
     const criticalCount = scan.critical || 0;
     const highCount = scan.high || 0;
     const mediumCount = scan.medium || 0;
     const lowCount = scan.low || 0;
     const newState: ReportEditorState = {
       title: scan.originalName.replace(/\.(json|txt)$/i, '') + ' 보안점검 결과 보고서',
       startDate,
       endDate,
       officer: '',
       manager: '',
       director: '',
       highOk: '0',
       highNok: String(criticalCount + highCount),
       midOk: '0',
       midNok: String(mediumCount),
       lowOk: '0',
       lowNok: String(lowCount),
       diskRoot: '0',
       diskHome: '0',
       diskBoot: '0',
     };

     setEditorState(newState);
     updatePreview(newState);
       };

  let previewUpdateTimeout: NodeJS.Timeout;

  const handleEditorChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { id, value } = e.target;
    setEditorState(prev => ({
      ...prev,
      [id]: value
    }));
    // Debounce preview update to avoid too frequent updates
    clearTimeout(previewUpdateTimeout);
    previewUpdateTimeout = setTimeout(() => {
      updatePreview();
    }, 300);
  };

  const updatePreview = (stateOverride?: ReportEditorState) => {
    // Use override state if provided (for async setEditorState before flush)
    const state = stateOverride || editorState;
    const scan = stateOverride ? selectedScan : selectedScan;

    // severity 매핑: 상(highNok) = critical + high 합계, 중(midNok) = medium, 하(lowNok) = low
    const highNok = parseInt(state.highNok) || 0;
    const midNok = parseInt(state.midNok) || 0;
    const lowNok = parseInt(state.lowNok) || 0;

    // Split 상(highNok) into critical + high using original scan ratio if available
    let criticalCount = Math.round(highNok * 0.5);
    let highCount = Math.round(highNok * 0.5);
    if (scan) {
      const totalOrigin = (scan.critical || 0) + (scan.high || 0);
      if (totalOrigin > 0 && highNok > 0) {
        const ratio = highNok / totalOrigin;
        criticalCount = Math.round((scan.critical || 0) * ratio);
        highCount = highNok - criticalCount;
      }
    }

    // Build action items from selected scan findings
    const findings = (scan?.findings as Array<Record<string, unknown>>) || [];
    const actionItems = findings.map((f: any) => ({
      priority: f.severity === 'critical' ? '1' : f.severity === 'high' ? '2' : f.severity === 'medium' ? '3' : '4',
      severity: f.severity || 'medium',
      title: f.title || f.name || '',
      desc: f.description || f.desc || '',
      recommendation: f.recommendation || f.remediation || '',
      checkItemCode: f.code || f.checkItemCode || '',
      checkItemName: f.title || f.name || '',
      description: f.description || f.desc || '',
      remediation: f.recommendation || f.remediation || '',
      impact: f.impact || '',
      evidenceLog: f.evidence || f.evidenceLog || '',
    }));

    // Simple scoring based on vulnerability counts (uses state override)
    const totalVulns = highNok + midNok + lowNok;
    const score = Math.max(0, 100 - (totalVulns * 10));

    const reportData = {
      targetName: state.title || '서버 보안점검 결과 보고서',
      version: '1.0',
      score,
      severityCounts: {
        critical: criticalCount,
        high: highCount,
        medium: midNok,
        low: lowNok,
      },
      actionItems,
    };

    const html = generateReportHtml(reportData);
    setPreviewContent(html);
  };

   const handleGenerateReport = async () => {
     if (!selectedScan) return;
     
     setGenerating(true);
     try {
       // Save editor state to database (best-effort, non-blocking for report)
       fetch(`/api/unified-view`, {
         method: 'POST',
         headers: {
           'Content-Type': 'application/json',
         },
         body: JSON.stringify({
           scanId: selectedScan.id,
           editorState: editorState,
         }),
       }).catch(() => {}); // fire-and-forget — non-critical
       
       // Generate report via API (uses Prisma server-side)
       const res = await fetch('/api/reports', {
         method: 'POST',
         headers: {
           'Content-Type': 'application/json',
         },
         body: JSON.stringify({
           scanUploadId: selectedScan.id,
           title: editorState.title || selectedScan.originalName + ' 보안점검 결과 보고서',
           type: 'unified_assessment',
           status: 'completed',
           version: '1.0',
         }),
       });
       
       if (res.ok) {
         alert('통합 보고서가 성공적으로 생성 및 저장되었습니다.');
       } else {
         const errData = await res.json();
         throw new Error(errData.message || '보고서 생성 실패');
       }
      } catch (error) {
        const msg = error instanceof Error ? error.message : '알 수 없는 오류';
        console.error('Failed to generate report:', error);
        alert(`보고서 생성 중 오류가 발생했습니다: ${msg}`);
     } finally {
       setGenerating(false);
     }
   };

  const handlePrint = () => {
    window.print();
  };

  const [pdfExporting, setPdfExporting] = useState(false);
  const handlePdfDownload = async () => {
    if (!reportRef.current || pdfExporting) return;
    setPdfExporting(true);
    try {
      const { exportElementToPdf } = await import('@/lib/pdf-export');
      const baseName = (editorState.title || '통합보안보고서').replace(/[\\/:*?"<>|]/g, '_');
      await exportElementToPdf(reportRef.current, `${baseName}_${new Date().toISOString().slice(0, 10)}.pdf`, {
        backgroundColor: '#0D1321',
      });
      toast.success('PDF가 다운로드되었습니다.');
    } catch {
      toast.error('PDF 생성 중 오류가 발생했습니다. 다시 시도해주세요.');
    } finally {
      setPdfExporting(false);
    }
  };

  if (loading) {
     return (
       <div className="flex h-screen items-center justify-center">
         <div className="text-center">
           <div className="w-12 h-12 rounded-full bg-brand-accent/20 text-brand-accent flex items-center justify-center mb-4">
             <span className="text-2xl">🔄</span>
           </div>
           <p className="text-text-secondary">로딩 중...</p>
          </div>
        </div>
      );
    }


      return (
        <div className="flex flex-col lg:flex-row min-h-screen bg-[#080B11]">
          {/* [좌측] 실시간 데이터 에디터 */}
          <aside className="w-full lg:w-[400px] bg-[#0D1321] text-slate-200 p-6 lg:fixed lg:h-screen lg:overflow-y-auto border-r border-slate-800 z-10">
           <div className="flex items-center gap-3 mb-6">
             <svg className="w-8 h-8 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2-2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path>
             </svg>
             <div>
               <h2 className="font-bold text-lg text-white leading-tight">통합 보고서 에디터</h2>
               <p className="text-xs text-slate-500">값을 바꾸면 실시간으로 우측에 반영됩니다.</p>
             </div>
           </div>

        <div className="space-y-6">
          {/* 기본 정보 변경 */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 border-b border-slate-700 pb-2">1. 기본정보 편집</h3>
            <div>
              <label className="block text-xs mb-1 text-slate-400">보고서 제목</label>
              <input
                type="text"
                id="title"
                value={editorState.title}
                onChange={handleEditorChange}
                className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-1.5 text-sm text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs mb-1 text-slate-400">시작일</label>
                <input
                  type="date"
                  id="startDate"
                  value={editorState.startDate}
                  onChange={handleEditorChange}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-1.5 text-sm text-white focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div>
                <label className="block text-xs mb-1 text-slate-400">종료일</label>
                <input
                  type="date"
                  id="endDate"
                  value={editorState.endDate}
                  onChange={handleEditorChange}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-1.5 text-sm text-white focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs mb-1 text-slate-400">담당자</label>
                <input
                  type="text"
                  id="officer"
                  value={editorState.officer}
                  onChange={handleEditorChange}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div>
                <label className="block text-xs mb-1 text-slate-400">관리자</label>
                <input
                  type="text"
                  id="manager"
                  value={editorState.manager}
                  onChange={handleEditorChange}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div>
                <label className="block text-xs mb-1 text-slate-400">책임자</label>
                <input
                  type="text"
                  id="director"
                  value={editorState.director}
                  onChange={handleEditorChange}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>
          </div>

          {/* 통계 수치 변경 */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 border-b border-slate-700 pb-2">2. 위험도 통계 편집 (요약표용)</h3>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div></div>
              <div className="text-emerald-400 font-semibold">양호</div>
              <div className="text-red-400 font-semibold">취약</div>
            </div>
            <div className="grid grid-cols-3 gap-2 items-center">
              <span className="text-xs text-slate-400">상 (총 12개)</span>
              <input
                type="number"
                id="highOk"
                value={editorState.highOk}
                onChange={handleEditorChange}
                className="bg-slate-900 text-center border border-slate-700 rounded p-1 text-xs text-white focus:outline-none focus:border-cyan-500"
              />
              <input
                type="number"
                id="highNok"
                value={editorState.highNok}
                onChange={handleEditorChange}
                className="bg-slate-900 text-center border border-slate-700 rounded p-1 text-xs text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div className="grid grid-cols-3 gap-2 items-center">
              <span className="text-xs text-slate-400">중 (총 11개)</span>
              <input
                type="number"
                id="midOk"
                value={editorState.midOk}
                onChange={handleEditorChange}
                className="bg-slate-900 text-center border border-slate-700 rounded p-1 text-xs text-white focus:outline-none focus:border-cyan-500"
              />
              <input
                type="number"
                id="midNok"
                value={editorState.midNok}
                onChange={handleEditorChange}
                className="bg-slate-900 text-center border border-slate-700 rounded p-1 text-xs text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div className="grid grid-cols-3 gap-2 items-center">
              <span className="text-xs text-slate-400">하 (총 7개)</span>
              <input
                type="number"
                id="lowOk"
                value={editorState.lowOk}
                onChange={handleEditorChange}
                className="bg-slate-900 text-center border border-slate-700 rounded p-1 text-xs text-white focus:outline-none focus:border-cyan-500"
              />
              <input
                type="number"
                id="lowNok"
                value={editorState.lowNok}
                onChange={handleEditorChange}
                className="bg-slate-900 text-center border border-slate-700 rounded p-1 text-xs text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          {/* 서버 자원 지표 변경 */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 border-b border-slate-700 pb-2">3. 디스크 사용률 (%)</h3>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs mb-1 text-slate-400">/ (Root)</label>
                <input
                  type="number"
                  id="diskRoot"
                  value={editorState.diskRoot}
                  onChange={handleEditorChange}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div>
                <label className="block text-xs mb-1 text-slate-400">/home</label>
                <input
                  type="number"
                  id="diskHome"
                  value={editorState.diskHome}
                  onChange={handleEditorChange}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-xs mb-1 text-slate-400">/boot</label>
                <input
                  type="number"
                  id="diskBoot"
                  value={editorState.diskBoot}
                  onChange={handleEditorChange}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>
          </div>

          {/* 인쇄 유도 영역 */}
          <div className="bg-indigo-950 border border-indigo-800 rounded-lg p-4 mt-8">
            <h4 className="text-xs font-bold text-indigo-300 uppercase tracking-wide mb-1">인쇄 및 PDF 다운로드</h4>
            <p className="text-xs text-indigo-200 mb-3 leading-relaxed">인쇄는 브라우저 인쇄 창을, PDF 다운로드는 A4 다중 페이지 PDF 파일을 생성합니다.</p>
            <Button
              variant="outline"
              onClick={handlePrint}
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-2 px-4 rounded text-sm shadow flex items-center justify-center gap-2 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"></path>
              </svg>
              결과 보고서 인쇄 / PDF 저장
            </Button>
            <button
              onClick={handlePdfDownload}
              disabled={pdfExporting || !reportRef.current}
              className="mt-2 w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-semibold py-2 px-4 rounded text-sm shadow flex items-center justify-center gap-2 transition-colors"
            >
              {pdfExporting ? (
                <><span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin inline-block" /> PDF 생성 중…</>
              ) : (
                <><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3M3 17v2a2 2 0 002 2h14a2 2 0 002-2v-2M7 9l5-5 5 5" /></svg> PDF 파일 다운로드</>
              )}
            </button>
            
            {/* Generate Report Button */}
            {selectedScan && (
              <div className="mt-4">
                <Button
                  variant="primary"
                  onClick={handleGenerateReport}
                  disabled={generating}
                  className="w-full mt-2"
                >
                  {generating ? '보고서 생성 중...' : '통합 보고서 생성'}
                </Button>
              </div>
            )}
          </div>
          
          <p className="text-[10px] text-slate-600 text-center mt-8">CERT SecurityAI Lab — 통합 보안 보고서</p>
          </div>
        </aside>

        {/* [우측] 리얼타임 보고서 출력 영역 (A4 타겟팅) */}
        <main className="flex-1 lg:ml-[400px] p-4 md:p-8 lg:p-12 xl:p-16 flex justify-center bg-[#060D1C]">
          {/* A4 용지 규격을 시뮬레이션하는 문서 래퍼 */}
          <div id="report-document" ref={reportRef} className="w-full max-w-4xl bg-[#0D1321] shadow-2xl border border-slate-800 p-6 md:p-12 print-page text-sm text-slate-300 leading-relaxed transition-all duration-300">
            {/* Preview content will be injected here */}
            <div
              className="min-h-[1000px]"
              dangerouslySetInnerHTML={{ __html: previewContent }}
            />
          </div>
        </main>
      </div>
  );
}