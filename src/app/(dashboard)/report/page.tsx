'use client';

import { useState, useEffect } from 'react';
import ReportPage from '@/components/report/ReportPage';

export default function DashboardReportPage() {
  const [assetId, setAssetId] = useState('asset_linux_001');

  useEffect(() => {
    setAssetId(localStorage.getItem('selectedAssetId') || 'asset_linux_001');
  }, []);

  return <ReportPage assetId={assetId} />;
}
