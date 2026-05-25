'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/app/(app)/ui/Card';
import { Button } from '@/app/(app)/ui/Button';
import { Badge } from '@/app/(app)/ui/Badge';
import Link from 'next/link';

interface DiagnosticItem {
  id: string;
  ipAddress: string;
  hostname: string | null;
  osInfo: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
  asset: { name: string; type: string; address: string } | null;
  _count: { evaluations: number };
}

export default function DiagnosticsList() {
  const [diagnostics, setDiagnostics] = useState<DiagnosticItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDiagnostics();
  }, []);

  const loadDiagnostics = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/diagnostics');
      if (res.ok) {
        const data = await res.json();
        setDiagnostics(data.diagnostics);
      }
    } catch { /* ignore */ }
    setLoading(false);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'COMPLETED': return <Badge level="low">완료</Badge>;
      case 'RUNNING': return <Badge level="medium">진행중</Badge>;
      case 'FAILED': return <Badge level="critical">실패</Badge>;
      default: return <Badge level="neutral">대기중</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[--text-primary]">진단 결과</h1>
          <p className="text-sm text-[--text-secondary] mt-1">수행된 보안 진단 결과 목록</p>
        </div>
        <Link href="/scan">
          <Button variant="primary">새 진단</Button>
        </Link>
      </div>

      {loading ? (
        <Card className="text-center py-12">
          <p className="text-text-secondary">로딩 중...</p>
        </Card>
      ) : diagnostics.length === 0 ? (
        <Card className="text-center py-12">
          <div className="text-4xl mb-4">🔍</div>
          <h3 className="text-lg font-medium text-text-primary mb-2">진단 결과가 없습니다</h3>
          <p className="text-sm text-text-secondary mb-6">서버 진단을 실행하고 결과를 확인하세요.</p>
          <Link href="/scan">
            <Button variant="primary">서버 진단하기</Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-3">
          {diagnostics.map(d => (
            <Link key={d.id} href={`/dashboard/diagnostics/${d.id}`}>
              <Card className="hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 flex-1">
                    <div className="w-10 h-10 rounded-xl bg-[--bg-elevated] flex items-center justify-center text-lg">
                      {d.status === 'COMPLETED' ? '✅' : d.status === 'FAILED' ? '❌' : '⏳'}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-text-primary">{d.hostname || d.ipAddress}</span>
                        {getStatusBadge(d.status)}
                        <span className="text-xs text-text-secondary">
                          평가 {d._count.evaluations}건
                        </span>
                      </div>
                      <p className="text-xs text-text-secondary mt-0.5">
                        IP: {d.ipAddress}
                        {d.asset ? ` · ${d.asset.name} (${d.asset.type})` : ''}
                        {d.osInfo ? ` · ${d.osInfo}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="text-right ml-4">
                    <p className="text-xs text-text-secondary">
                      {new Date(d.createdAt).toLocaleDateString('ko-KR')}
                    </p>
                    <p className="text-[10px] text-text-secondary">
                      {new Date(d.createdAt).toLocaleTimeString('ko-KR')}
                    </p>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
