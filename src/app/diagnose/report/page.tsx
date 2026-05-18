'use client';

import { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import ReportPage from '@/components/report/ReportPage';

export default function DiagnoseReportPage() {
  const [assetId, setAssetId] = useState('');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('selectedAssetId') || '';
    setAssetId(saved);
    setReady(true);
  }, []);

  if (!ready) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Loader2 className="h-8 w-8 text-cyan-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 p-6">
      <ReportPage assetId={assetId} />
    </div>
  );
}
