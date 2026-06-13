'use client';

import { useState, useCallback } from 'react';

export interface LogsQueryParams {
  page: number;
  pageSize: number;
  search?: string;
  type?: string;
  dateFrom?: string;
  dateTo?: string;
}

import type { LogEntry as LogTableEntry } from '../LogTable';

export type LogEntry = LogTableEntry;

export interface LogsResponse {
  logs: LogEntry[];
  pagination: {
    total: number;
    totalPages: number;
    currentPage: number;
    pageSize: number;
  };
  filters?: {
    types: { type: string; count: number }[];
  };
}

export function useLogs() {
  const [logsData, setLogsData] = useState<LogsResponse | null>(null);
  const [logsLoading, setLogsLoading] = useState(false);
  const [logPage, setLogPage] = useState(1);
  const [logSearch, setLogSearch] = useState('');
  const [logType, setLogType] = useState('');
  const [logDateFrom, setLogDateFrom] = useState('');
  const [logDateTo, setLogDateTo] = useState('');
  const pageSize = 30;

  const loadLogs = useCallback(async (resetPage = false) => {
    setLogsLoading(true);
    const page = resetPage ? 1 : logPage;
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
      if (logSearch) params.set('search', logSearch);
      if (logType) params.set('type', logType);
      if (logDateFrom) params.set('dateFrom', logDateFrom);
      if (logDateTo) params.set('dateTo', logDateTo);
      const res = await fetch(`/api/admin/logs?${params}`);
      if (res.ok) {
        const data = await res.json();
        setLogsData(data);
        if (resetPage) setLogPage(1);
      }
    } catch (err) {
      console.error('Failed to load logs:', err);
    }
    setLogsLoading(false);
  }, [logPage, logSearch, logType, logDateFrom, logDateTo]);

  const resetFilters = useCallback(() => {
    setLogSearch('');
    setLogType('');
    setLogDateFrom('');
    setLogDateTo('');
    setLogPage(1);
  }, []);

  return {
    logsData,
    logsLoading,
    logPage,
    logSearch,
    logType,
    logDateFrom,
    logDateTo,
    setLogPage,
    setLogSearch,
    setLogType,
    setLogDateFrom,
    setLogDateTo,
    loadLogs,
    resetFilters,
  };
}
