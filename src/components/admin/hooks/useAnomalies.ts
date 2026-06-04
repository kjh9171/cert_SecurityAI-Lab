'use client';

import { useState, useCallback } from 'react';

export interface AnomalyItem {
  id: string;
  type: string;
  title: string;
  description: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  count?: number;
  samples?: string[];
  lastAt?: string;
}

export interface AnomaliesResponse {
  summary: {
    total: number;
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
  anomalies: AnomalyItem[];
}

export function useAnomalies() {
  const [anomaliesData, setAnomaliesData] = useState<AnomaliesResponse | null>(null);
  const [anomaliesLoading, setAnomaliesLoading] = useState(false);

  const loadAnomalies = useCallback(async () => {
    setAnomaliesLoading(true);
    try {
      const res = await fetch('/api/admin/anomalies');
      if (res.ok) {
        const data = await res.json();
        setAnomaliesData(data);
      }
    } catch (err) {
      console.error('Failed to load anomalies:', err);
    }
    setAnomaliesLoading(false);
  }, []);

  return {
    anomaliesData,
    anomaliesLoading,
    loadAnomalies,
  };
}
