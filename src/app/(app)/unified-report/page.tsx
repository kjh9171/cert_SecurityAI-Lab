'use client';

import { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { Button } from '@/app/(app)/ui/Button';
import { generateReportHtml } from '@/app/(app)/reports/reportHtmlTemplate';
import { IntegratedReportPanel } from '@/components/security/IntegratedReportPanel';

interface ScanFinding {
  severity?: string;
  title?: string;
  name?: string;
  description?: string;
  desc?: string;
  recommendation?: string;
  remediation?: string;
  code?: string;
  checkItemCode?: string;
  impact?: string;
  evidence?: string;
  evidenceLog?: string;
}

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
  const [selectedScanId, setSelectedScanId] = useState<string>('');
  const selectedScan = scans.find((scan) => scan.id === selectedScanId) ?? scans[0] ?? null; // 첫 스캔 자동 선택
  const [loading, setLoading] = useState(true);
  const [editorState, setEditorState] = useState<ReportEditorState>(defaultEditorState);
  const [previewContent, setPreviewContent] = useState<string>('');
  const [generating, setGenerating] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void loadScans();
  }, []);

  // 선택한 스캔의 편집 상태를 서버에서 복원한다(브라우저 로컬 상태에만 의존하지 않음).
  useEffect(() => {
    if (!selectedScan?.id) return;
    let active = true;
    fetch(`/api/unified-view?type=editor-state&scanId=${encodeURIComponent(selectedScan.id)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.editorState) setEditorState((prev) => ({ ...prev, ...data.editorState }));
      })
      .catch(() => {});
    return () => { active = false; };
  }, [selectedScan?.id]);

  const loadScans = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/scan');
      if (res.ok) {
        const data = await res.json();
        const loaded: ScanUpload[] = data.scans || [];
        setScans(loaded);
        if (loaded.length > 0) setSelectedScanId(loaded[0].id);
      }
    } catch {
      console.error('Failed to load scans');
    }
    setLoading(false);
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
    const findings = (scan?.findings as ScanFinding[]) || [];
    const actionItems = findings.map((f) => ({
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
        backgroundColor: '#ffffff',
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
           <div className="mx-auto h-10 w-10 animate-spin rounded-full border border-[#d1d5db] border-t-white" />
           <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#888888]">로딩 중...</p>
          </div>
        </div>
      );
    }


      return (
        <div className="min-h-screen bg-[#f8fafc]">
          <div className="p-4">
            <IntegratedReportPanel />
          </div>
        <div className="flex min-h-screen flex-col bg-[#f8fafc] break-keep lg:flex-row print:hidden">
          {/* [좌측] 실시간 데이터 에디터 */}
          <aside className="z-10 w-full border-r border-[#e2e8f0] bg-white p-6 text-[#4a4a4a] lg:fixed lg:h-screen lg:w-[400px] lg:overflow-y-auto print:hidden">
           <div className="flex items-center gap-3 mb-6">
             <svg className="h-7 w-7 text-[#737373]" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2-2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path>
             </svg>
             <div>
               <h2 className="text-[15px] font-semibold leading-tight tracking-tight text-[#333333]">통합 보고서 에디터</h2>
               <p className="text-[11px] text-[#888888]">값을 바꾸면 실시간으로 우측에 반영됩니다.</p>
             </div>
           </div>

        <div className="space-y-6">
          {/* 기본 정보 변경 */}
          <div className="space-y-3">
            <h3 className="border-b border-[#e2e8f0] pb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#7d7d7d]">1. 기본정보 편집</h3>
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.08em] text-[#888888]">보고서 제목</label>
              <input
                type="text"
                id="title"
                value={editorState.title}
                onChange={handleEditorChange}
                className="w-full border border-[#e2e8f0] bg-transparent px-3 py-1.5 text-[12px] text-[#333333] outline-none transition-colors focus:border-[#10b981]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.08em] text-[#888888]">시작일</label>
                <input
                  type="date"
                  id="startDate"
                  value={editorState.startDate}
                  onChange={handleEditorChange}
                  className="w-full border border-[#e2e8f0] bg-transparent px-3 py-1.5 text-[12px] text-[#333333] outline-none transition-colors focus:border-[#10b981]"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.08em] text-[#888888]">종료일</label>
                <input
                  type="date"
                  id="endDate"
                  value={editorState.endDate}
                  onChange={handleEditorChange}
                  className="w-full border border-[#e2e8f0] bg-transparent px-3 py-1.5 text-[12px] text-[#333333] outline-none transition-colors focus:border-[#10b981]"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.08em] text-[#888888]">담당자</label>
                <input
                  type="text"
                  id="officer"
                  value={editorState.officer}
                  onChange={handleEditorChange}
                  className="w-full border border-[#e2e8f0] bg-transparent px-2 py-1.5 text-[11px] text-[#333333] outline-none transition-colors focus:border-[#10b981]"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.08em] text-[#888888]">관리자</label>
                <input
                  type="text"
                  id="manager"
                  value={editorState.manager}
                  onChange={handleEditorChange}
                  className="w-full border border-[#e2e8f0] bg-transparent px-2 py-1.5 text-[11px] text-[#333333] outline-none transition-colors focus:border-[#10b981]"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.08em] text-[#888888]">책임자</label>
                <input
                  type="text"
                  id="director"
                  value={editorState.director}
                  onChange={handleEditorChange}
                  className="w-full border border-[#e2e8f0] bg-transparent px-2 py-1.5 text-[11px] text-[#333333] outline-none transition-colors focus:border-[#10b981]"
                />
              </div>
            </div>
          </div>

          {/* 통계 수치 변경 */}
          <div className="space-y-3">
            <h3 className="border-b border-[#e2e8f0] pb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#7d7d7d]">2. 위험도 통계 편집 (요약표용)</h3>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div></div>
              <div className="text-emerald-600/80">양호</div>
              <div className="text-red-600/80">취약</div>
            </div>
            <div className="grid grid-cols-3 gap-2 items-center">
              <span className="text-[11px] text-[#888888]">상 (총 12개)</span>
              <input
                type="number"
                id="highOk"
                value={editorState.highOk}
                onChange={handleEditorChange}
                className="border border-[#e2e8f0] bg-transparent p-1 text-center text-[11px] text-[#333333] outline-none transition-colors focus:border-[#10b981]"
              />
              <input
                type="number"
                id="highNok"
                value={editorState.highNok}
                onChange={handleEditorChange}
                className="border border-[#e2e8f0] bg-transparent p-1 text-center text-[11px] text-[#333333] outline-none transition-colors focus:border-[#10b981]"
              />
            </div>
            <div className="grid grid-cols-3 gap-2 items-center">
              <span className="text-[11px] text-[#888888]">중 (총 11개)</span>
              <input
                type="number"
                id="midOk"
                value={editorState.midOk}
                onChange={handleEditorChange}
                className="border border-[#e2e8f0] bg-transparent p-1 text-center text-[11px] text-[#333333] outline-none transition-colors focus:border-[#10b981]"
              />
              <input
                type="number"
                id="midNok"
                value={editorState.midNok}
                onChange={handleEditorChange}
                className="border border-[#e2e8f0] bg-transparent p-1 text-center text-[11px] text-[#333333] outline-none transition-colors focus:border-[#10b981]"
              />
            </div>
            <div className="grid grid-cols-3 gap-2 items-center">
              <span className="text-[11px] text-[#888888]">하 (총 7개)</span>
              <input
                type="number"
                id="lowOk"
                value={editorState.lowOk}
                onChange={handleEditorChange}
                className="border border-[#e2e8f0] bg-transparent p-1 text-center text-[11px] text-[#333333] outline-none transition-colors focus:border-[#10b981]"
              />
              <input
                type="number"
                id="lowNok"
                value={editorState.lowNok}
                onChange={handleEditorChange}
                className="border border-[#e2e8f0] bg-transparent p-1 text-center text-[11px] text-[#333333] outline-none transition-colors focus:border-[#10b981]"
              />
            </div>
          </div>

          {/* 서버 자원 지표 변경 */}
          <div className="space-y-3">
            <h3 className="border-b border-[#e2e8f0] pb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#7d7d7d]">3. 디스크 사용률 (%)</h3>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.08em] text-[#888888]">/ (Root)</label>
                <input
                  type="number"
                  id="diskRoot"
                  value={editorState.diskRoot}
                  onChange={handleEditorChange}
                  className="w-full border border-[#e2e8f0] bg-transparent px-2 py-1 text-[11px] text-[#333333] outline-none transition-colors focus:border-[#10b981]"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.08em] text-[#888888]">/home</label>
                <input
                  type="number"
                  id="diskHome"
                  value={editorState.diskHome}
                  onChange={handleEditorChange}
                  className="w-full border border-[#e2e8f0] bg-transparent px-2 py-1 text-[11px] text-[#333333] outline-none transition-colors focus:border-[#10b981]"
                />
              </div>
              <div className="col-span-2">
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.08em] text-[#888888]">/boot</label>
                <input
                  type="number"
                  id="diskBoot"
                  value={editorState.diskBoot}
                  onChange={handleEditorChange}
                  className="w-full border border-[#e2e8f0] bg-transparent px-2 py-1 text-[11px] text-[#333333] outline-none transition-colors focus:border-[#10b981]"
                />
              </div>
            </div>
          </div>

          {/* 인쇄 유도 영역 */}
          <div className="mt-8 border border-[#e2e8f0] bg-[#fafafa] p-4">
            <h4 className="mb-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#7d7d7d]">인쇄 및 PDF 다운로드</h4>
            <p className="mb-3 text-[11px] leading-relaxed text-[#7d7d7d]">인쇄는 브라우저 인쇄 창을, PDF 다운로드는 A4 다중 페이지 PDF 파일을 생성합니다.</p>
            <Button
              variant="outline"
              onClick={handlePrint}
              className="flex w-full items-center justify-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"></path>
              </svg>
              결과 보고서 인쇄 / PDF 저장
            </Button>
            <button
              onClick={handlePdfDownload}
              disabled={pdfExporting || !reportRef.current}
              className="mt-2 flex w-full items-center justify-center gap-2 border border-[#e2e8f0] px-4 py-2 text-[13px] font-medium text-[#555555] transition-colors duration-300 hover:border-[#10b981]/60 hover:text-[#10b981] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {pdfExporting ? (
                <><span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border border-[#c0c0c0] border-t-white" /> PDF 생성 중…</>
              ) : (
                <><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3M3 17v2a2 2 0 002 2h14a2 2 0 002-2v-2M7 9l5-5 5 5" /></svg> PDF 파일 다운로드</>
              )}
            </button>
            
            {/* Generate Report Button */}
            {selectedScan && (
              <div className="mt-4">
                <label className="block text-[12px] font-medium text-[#475569]" htmlFor="report-scan-select">
                  보고서 대상 스캔
                </label>
                <select
                  id="report-scan-select"
                  value={selectedScan.id}
                  onChange={(e) => setSelectedScanId(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#e2e8f0] bg-white px-3 py-2 text-[12px] text-[#0f172a]"
                >
                  {scans.map((scan) => (
                    <option key={scan.id} value={scan.id}>
                      {scan.originalName || scan.fileName || scan.id} ({new Date(scan.createdAt).toLocaleDateString()})
                    </option>
                  ))}
                </select>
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
          
          <p className="mt-8 text-center font-mono text-[10px] uppercase tracking-[0.08em] text-[#9c9c9c]">CERT SecurityAI Lab — 통합 보안 보고서</p>
          </div>
        </aside>

        {/* [우측] 리얼타임 보고서 출력 영역 (A4 타겟팅) */}
        <main className="flex flex-1 justify-center bg-[#f8fafc] p-4 print:m-0 print:ml-0 print:p-0 md:p-8 lg:ml-[400px] lg:p-12 xl:p-16">
          {/* A4 용지 규격을 시뮬레이션하는 문서 래퍼 */}
          <div id="report-document" ref={reportRef} className="print-page w-full max-w-4xl border border-[#e2e8f0] bg-white p-6 text-[13px] leading-relaxed text-[#555555] transition-all duration-300 md:p-12">
            {/* Preview content will be injected here */}
            <div
              className="min-h-[1000px]"
              dangerouslySetInnerHTML={{ __html: previewContent }}
            />
          </div>
        </main>
      </div>
        </div>
  );
}