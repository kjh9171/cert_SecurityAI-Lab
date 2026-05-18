'use client';

import { useState, useEffect } from 'react';
import ReportPage from '@/components/report/ReportPage';

export default function DiagnoseReportPage() {
  const [assetId, setAssetId] = useState('asset_linux_001');
  
  useEffect(() => {
    setAssetId(localStorage.getItem('selectedAssetId') || 'asset_linux_001');
  }, []);
  
  return (
    <div className="min-h-screen bg-slate-950 p-6">
      <ReportPage assetId={assetId} />
    </div>
  );
}