'use client';

import { useState, useEffect } from 'react';
import ReportPage from '@/components/report/ReportPage';

export default function DashboardReportPage() {
  const [assetId, setAssetId] = useState('');
  const [reportId, setReportId] = useState('');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const savedAssetId = localStorage.getItem('selectedAssetId') || '';
    const savedReportId = localStorage.getItem('selectedReportId') || '';
    setAssetId(savedAssetId);
    setReportId(savedReportId);
    setReady(true);
  }, []);

  if (!ready) return null;

  return <ReportPage assetId={assetId} reportId={reportId} />;
}
