'use client';

import { useEffect, useState, useRef } from 'react';
import { generateReportHtml } from '@/app/(app)/reports/reportHtmlTemplate';

interface ReportPreviewProps {
  editorState: {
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
  };
  selectedScan: {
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
  } | null;
}

export default function ReportPreview({ editorState, selectedScan }: ReportPreviewProps) {
  const [htmlContent, setHtmlContent] = useState<string>('');
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [loading, setLoading] = useState<boolean>(false);

  // Generate HTML content when editor state or selected scan changes
  useEffect(() => {
    if (!selectedScan) {
      setHtmlContent('');
      return;
    }

    setLoading(true);
    // Generate report data from editor state and selected scan
    const reportData = {
      targetName: editorState.title || '서버 보안점검 결과 보고서',
      version: '1.0',
      score: calculateScore(editorState),
      severityCounts: {
        critical: parseInt(editorState.highNok) || 0,
        high: parseInt(editorState.midNok) || 0,
        medium: parseInt(editorState.lowNok) || 0,
        low: 0,
      },
      // In a real implementation, actionItems would come from scan findings
      actionItems: [],
    };

    const html = generateReportHtml(reportData);
    setHtmlContent(html);
    setLoading(false);
  }, [editorState, selectedScan]);

  // Update iframe content when HTML changes
  useEffect(() => {
    if (!iframeRef.current || !htmlContent) return;

    const iframeDoc = iframeRef.current.contentDocument || iframeRef.current.contentWindow?.document;
    if (iframeDoc) {
      iframeDoc.open();
      iframeDoc.write(htmlContent);
      iframeDoc.close();
    }
  }, [htmlContent]);

  const calculateScore = (state: ReportPreviewProps['editorState']) => {
    const total = (parseInt(state.highNok) || 0) + 
                  (parseInt(state.midNok) || 0) + 
                  (parseInt(state.lowNok) || 0);
    return Math.max(0, 100 - (total * 10));
  };

  if (loading) {
    return <div className="flex h-[400px] items-center justify-center text-[11px] text-[#888888]">
      보고서 미리보기를 생성하는 중...
    </div>;
  }

  if (!selectedScan) {
    return <div className="flex h-[400px] items-center justify-center text-[11px] text-[#929292]">
      스캔을 선택하면 보고서 미리보기가 여기에 표시됩니다.
    </div>;
  }

  return (
    <div className="relative h-[800px] min-h-[600px] w-full overflow-hidden border border-[#e2e8f0] bg-white">
      {/* Loading overlay */}
      {loading && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#acacac]">
          <div className="text-[11px] text-[#888888]">보고서 생성 중...</div>
        </div>
      )}
      
      {/* Iframe for safe HTML rendering */}
      <iframe
        ref={iframeRef}
        title="Report preview"
        className="h-full w-full border-0"
        sandbox="allow-scripts allow-same-origin"
      />
    </div>
  );
}
