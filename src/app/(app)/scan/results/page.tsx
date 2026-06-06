'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/app/(app)/ui/Card';
import { Button } from '@/app/(app)/ui/Button';
import { Badge } from '@/app/(app)/ui/Badge';
import Link from 'next/link';

// 스캔 결과 정보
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

// 자산 그룹 정보
interface AssetGroup {
  assetId: string | null;
  assetName: string;
  scans: ScanUpload[];
  totalScans: number;
  firstScan: ScanUpload | null;
  latestScan: ScanUpload | null;
  improvement: { score: number; critical: number; high: number } | null;
}

// 저장된 보고서 정보
interface SavedReport {
  id: string;
  title: string;
  type: string;
  createdAt: string;
  updatedAt: string;
  asset?: { name: string; type: string; address: string } | null;
}

export default function ScanResults() {
  // 진단이력 데이터
  const [scans, setScans] = useState<ScanUpload[]>([]);
  // 자산그룹 데이터
  const [assetGroups, setAssetGroups] = useState<AssetGroup[]>([]);
  // 저장보고서 데이터
  const [reports, setReports] = useState<SavedReport[]>([]);
  // 로딩 상태 변수
  const [loading, setLoading] = useState(true);
  // 선택된진단 상태
  const [selectedScan, setSelectedScan] = useState<ScanUpload | null>(null);
  // 선택된자산 상태
  const [selectedGroup, setSelectedGroup] = useState<AssetGroup | null>(null);
  // 활성 탭 식별자
  const [activeTab, setActiveTab] = useState<'scans' | 'reports'>('scans');
  // 삭제중인 보고서ID
  const [deletingReportId, setDeletingReportId] = useState<string | null>(null);

  // 컴포넌트 초기화
  useEffect(() => {
    const initData = async () => {
      setLoading(true);
      await Promise.all([loadScans(), loadReports()]);
      setLoading(false);
    };
    initData();
  }, []);

  // 진단목록 조회
  const loadScans = async () => {
    try {
      const res = await fetch('/api/scan');
      if (res.ok) {
        const data = await res.json();
        setScans(data.scans || []);
        setAssetGroups(data.assetGroups || []);
      }
    } catch {
      console.error('Failed to load scans');
    }
  };

  // 저장보고서 조회
  const loadReports = async () => {
    try {
      const res = await fetch('/api/reports?includeDetails=false');
      if (res.ok) {
        const data = await res.json();
        setReports(data.reports || []);
      }
    } catch {
      console.error('Failed to load reports');
    }
  };

  // 보고서 삭제 처리
  const handleDeleteReport = async (id: string) => {
    if (!confirm('정말로 이 보고서를 삭제하시겠습니까?')) return;
    setDeletingReportId(id);
    try {
      const res = await fetch(`/api/reports?id=${id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        alert('보고서가 삭제되었습니다.');
        await loadReports();
      } else {
        const err = await res.json();
        alert(err.message || '보고서 삭제 실패');
      }
    } catch {
      alert('서버 연결 실패');
    }
    setDeletingReportId(null);
  };


  const scoreColor = (score: number | null) => {
    if (score == null) return 'text-slate-400';
    if (score >= 80) return 'text-green-400';
    if (score >= 60) return 'text-amber-400';
    return 'text-red-400';
  };

  const scoreBg = (score: number | null) => {
    if (score == null) return 'bg-slate-800 border-slate-700';
    if (score >= 80) return 'bg-green-900/20 border-green-900/30';
    if (score >= 60) return 'bg-amber-900/20 border-amber-900/30';
    return 'bg-red-900/20 border-red-900/30';
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (selectedScan) {
    return (
      <div className="space-y-6 max-w-5xl mx-auto">
        <button
          onClick={() => { setSelectedScan(null); setSelectedGroup(null); }}
          className="text-sm text-brand-accent hover:underline"
        >
          ← 결과 내역으로 돌아가기
        </button>

        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xl font-bold text-brand-primary">
                {selectedScan.originalName}
              </h2>
              <p className="text-xs text-text-secondary mt-1">
                {formatDate(selectedScan.createdAt)}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Link href="/reports">
                <Button variant="outline" className="text-xs py-1.5 h-auto">
                  보고서 보기
                </Button>
              </Link>
              <Link href="/scan">
                <Button variant="primary" className="text-xs py-1.5 h-auto">
                  새 진단
                </Button>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-3">
            <div className={`border rounded-xl p-4 text-center ${scoreBg(selectedScan.score)}`}>
              <p className={`text-2xl font-bold ${scoreColor(selectedScan.score)}`}>
                {selectedScan.score ?? '-'}
              </p>
              <p className="text-[10px] text-text-secondary">보안 점수</p>
            </div>
            <div className="bg-red-900/20 border border-red-900/30 rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-red-400">{selectedScan.critical}</p>
              <p className="text-[10px] text-text-secondary">치명</p>
            </div>
            <div className="bg-orange-900/20 border border-orange-900/30 rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-orange-400">{selectedScan.high}</p>
              <p className="text-[10px] text-text-secondary">높음</p>
            </div>
            <div className="bg-yellow-900/20 border border-yellow-900/30 rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-yellow-400">{selectedScan.medium}</p>
              <p className="text-[10px] text-text-secondary">보통</p>
            </div>
            <div className="bg-blue-900/20 border border-blue-900/30 rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-blue-400">{selectedScan.low}</p>
              <p className="text-[10px] text-text-secondary">낮음</p>
            </div>
          </div>
        </Card>

        {selectedScan.findings && (selectedScan.findings as Array<Record<string, unknown>>).length > 0 && (
          <Card>
            <h3 className="text-sm font-bold text-text-primary mb-3">
              발견된 취약점 ({(selectedScan.findings as Array<Record<string, unknown>>).length}건)
            </h3>
            <div className="space-y-2">
              {(selectedScan.findings as Array<{
                title?: string;
                description?: string;
                severity?: string;
                evidence?: string;
              }>).map((finding, idx) => {
                const sevColor = finding.severity === 'critical' ? 'border-red-900/50 bg-red-900/10'
                  : finding.severity === 'high' ? 'border-orange-900/50 bg-orange-900/10'
                  : finding.severity === 'medium' ? 'border-yellow-900/50 bg-yellow-900/10'
                  : 'border-green-900/50 bg-green-900/10';
                return (
                  <div key={idx} className={`border rounded-lg p-3 ${sevColor}`}>
                    <div className="flex items-start gap-2">
                      <span className="text-[10px] font-bold uppercase text-text-secondary">{finding.severity}</span>
                      <span className="text-xs font-bold text-text-primary">{finding.title || '미분류'}</span>
                    </div>
                    {finding.description && (
                      <p className="text-xs text-text-secondary mt-1">{finding.description}</p>
                    )}
                    {finding.evidence && (
                      <details className="mt-2">
                        <summary className="text-[10px] text-brand-accent cursor-pointer">근거 보기</summary>
                        <pre className="text-[10px] text-text-secondary mt-1 bg-gray-900 p-2 rounded whitespace-pre-wrap">{finding.evidence}</pre>
                      </details>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        )}
      </div>
    );
  }

  if (selectedGroup) {
    return (
      <div className="space-y-6 max-w-5xl mx-auto">
        <button
          onClick={() => setSelectedGroup(null)}
          className="text-sm text-brand-accent hover:underline"
        >
          ← 전체 목록으로 돌아가기
        </button>

        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xl font-bold text-brand-primary">{selectedGroup.assetName}</h2>
              <p className="text-xs text-text-secondary mt-1">
                총 {selectedGroup.totalScans}회 진단 | 최초: {selectedGroup.firstScan ? formatDate(selectedGroup.firstScan.createdAt) : '-'}
              </p>
            </div>
            <Link href="/scan">
              <Button variant="primary" className="text-xs py-1.5 h-auto">새 진단</Button>
            </Link>
          </div>

          {selectedGroup.improvement && (
            <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4 mb-4">
              <h4 className="text-xs font-bold text-text-primary mb-2">진단 비교 (최초 → 최신)</h4>
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center">
                  <p className={`text-lg font-bold ${selectedGroup.improvement.score >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {selectedGroup.improvement.score >= 0 ? '+' : ''}{selectedGroup.improvement.score}점
                  </p>
                  <p className="text-[10px] text-text-secondary">점수 변화</p>
                </div>
                <div className="text-center">
                  <p className={`text-lg font-bold ${selectedGroup.improvement.critical >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {selectedGroup.improvement.critical >= 0 ? '-' : '+'}{Math.abs(selectedGroup.improvement.critical)}건
                  </p>
                  <p className="text-[10px] text-text-secondary">치명 변화</p>
                </div>
                <div className="text-center">
                  <p className={`text-lg font-bold ${selectedGroup.improvement.high >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {selectedGroup.improvement.high >= 0 ? '-' : '+'}{Math.abs(selectedGroup.improvement.high)}건
                  </p>
                  <p className="text-[10px] text-text-secondary">높음 변화</p>
                </div>
              </div>
            </div>
          )}
        </Card>

        <Card>
          <h3 className="text-sm font-bold text-text-primary mb-3">진단 이력 ({selectedGroup.scans.length}건)</h3>
          <div className="space-y-2">
            {selectedGroup.scans.map((scan, idx) => {
              const isFirst = idx === 0;
              const isLatest = idx === selectedGroup.scans.length - 1;
              const label = isFirst ? '최초진단' : isLatest ? '최신진단' : `재진단 #${idx}`;
              return (
                <div
                  key={scan.id}
                  className="flex items-center justify-between p-3 bg-slate-800/30 border border-slate-700/50 rounded-lg hover:border-brand-accent/50 transition cursor-pointer"
                  onClick={() => setSelectedScan(scan)}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center border ${scoreBg(scan.score)}`}>
                      <span className={`text-sm font-bold ${scoreColor(scan.score)}`}>{scan.score ?? '-'}</span>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-text-primary">{label}</span>
                        {isFirst && <span className="text-[10px] bg-blue-900/30 text-blue-400 px-1.5 py-0.5 rounded">최초</span>}
                        {isLatest && <span className="text-[10px] bg-green-900/30 text-green-400 px-1.5 py-0.5 rounded">최신</span>}
                      </div>
                      <p className="text-[10px] text-text-secondary">{formatDate(scan.createdAt)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    {scan.critical > 0 && <span className="text-red-400 font-bold">C:{scan.critical}</span>}
                    {scan.high > 0 && <span className="text-orange-400 font-bold">H:{scan.high}</span>}
                    <span className="text-brand-accent text-[10px]">상세 →</span>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between border-b pb-4 border-slate-700/50">
        <div>
          <h1 className="text-2xl font-bold text-brand-primary">진단 이력 및 보고서</h1>
          <p className="text-sm text-text-secondary mt-1">
            자산별 진단 이력과 저장된 취약점 분석 보고서를 확인하고 관리합니다.
          </p>
        </div>
        <Link href="/scan">
          <Button variant="primary" className="text-xs py-1.5 h-auto">서버 진단</Button>
        </Link>
      </div>

      {/* 대시보드 통계 카드 */}
      <div className="grid grid-cols-4 gap-3">
        <div className="bg-bg-elevated border border-slate-700/50 rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-text-primary">{assetGroups.length}</p>
          <p className="text-[10px] text-text-secondary">등록 자산</p>
        </div>
        <div className="bg-bg-elevated border border-slate-700/50 rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-cyan-400">{scans.length}</p>
          <p className="text-[10px] text-text-secondary">총 진단</p>
        </div>
        <div className="bg-bg-elevated border border-slate-700/50 rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-green-400">
            {reports.length}
          </p>
          <p className="text-[10px] text-text-secondary">저장 보고서</p>
        </div>
        <div className="bg-bg-elevated border border-slate-700/50 rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-amber-400">
            {assetGroups.filter(g => g.totalScans > 1).length}
          </p>
          <p className="text-[10px] text-text-secondary">재진단 자산</p>
        </div>
      </div>

      {/* 탭 전환 버튼 */}
      <div className="flex border-b border-slate-700/50">
        <button
          onClick={() => setActiveTab('scans')}
          className={`px-4 py-2.5 text-sm font-bold border-b-2 transition-all ${
            activeTab === 'scans'
              ? 'border-brand-accent text-brand-accent'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          🖥️ 진단 이력
        </button>
        <button
          onClick={() => setActiveTab('reports')}
          className={`px-4 py-2.5 text-sm font-bold border-b-2 transition-all ${
            activeTab === 'reports'
              ? 'border-brand-accent text-brand-accent'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          📋 저장된 보고서
        </button>
      </div>

      {loading ? (
        <div className="text-center py-12 text-text-secondary">로딩 중...</div>
      ) : activeTab === 'scans' ? (
        assetGroups.length > 0 ? (
          <div className="space-y-3">
            {assetGroups.map((group) => {
              const latest = group.latestScan;
              const hasScan = latest && latest.score != null;
              return (
                <div
                  key={group.assetId || group.assetName}
                  className="bg-bg-elevated border border-slate-700/50 rounded-xl p-4 hover:border-brand-accent/50 transition cursor-pointer"
                  onClick={() => setSelectedGroup(group)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className={`w-14 h-14 rounded-xl flex items-center justify-center border ${scoreBg(latest?.score ?? null)}`}>
                        <span className={`text-lg font-bold ${scoreColor(latest?.score ?? null)}`}>
                          {hasScan ? latest!.score : '-'}
                        </span>
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-medium text-sm text-text-primary">{group.assetName}</h3>
                          {group.totalScans > 1 && (
                            <span className="text-[10px] bg-cyan-900/30 text-cyan-400 px-1.5 py-0.5 rounded font-medium">
                              {group.totalScans}회 진단
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-text-secondary mt-1">
                          최초: {group.firstScan ? formatDate(group.firstScan.createdAt) : '-'} | 
                          최신: {latest ? formatDate(latest.createdAt) : '-'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      {group.improvement && (
                        <div className="text-right">
                          <p className={`text-xs font-bold ${group.improvement.score >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                            {group.improvement.score >= 0 ? '+' : ''}{group.improvement.score}점
                          </p>
                          <p className="text-[10px] text-text-secondary">개선</p>
                        </div>
                      )}
                      <div className="hidden sm:flex items-center gap-2 text-xs">
                        {latest && latest.critical > 0 && <span className="text-red-400 font-bold">C:{latest.critical}</span>}
                        {latest && latest.high > 0 && <span className="text-orange-400 font-bold">H:{latest.high}</span>}
                      </div>
                      <span className="text-brand-accent text-xs">상세 →</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <Card className="text-center py-12">
            <h3 className="text-lg font-medium text-text-primary mb-2">진단 결과가 없습니다</h3>
            <p className="text-sm text-text-secondary mb-6">서버 진단을 수행하고 결과를 확인하세요.</p>
            <Link href="/scan">
              <Button variant="primary">서버 진단 하러가기</Button>
            </Link>
          </Card>
        )
      ) : (
        reports.length > 0 ? (
          <div className="space-y-3">
            {reports.map((report) => (
              <div
                key={report.id}
                className="bg-bg-elevated border border-slate-700/50 rounded-xl p-4 hover:border-brand-accent/50 transition flex items-center justify-between"
              >
                <div className="flex-1 min-w-0 mr-4">
                  <div className="flex items-center gap-2">
                    <h3 className="font-medium text-sm text-text-primary truncate">{report.title}</h3>
                    {report.asset?.name && (
                      <span className="text-[10px] bg-slate-700 text-text-secondary px-1.5 py-0.5 rounded font-medium">
                        {report.asset.name}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-text-secondary mt-1">
                    작성일: {formatDate(report.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Link href={`/reports?id=${report.id}`}>
                    <Button variant="outline" className="text-xs py-1.5 px-3 h-auto">
                      보기
                    </Button>
                  </Link>
                  <Button
                    variant="outline"
                    className="text-xs py-1.5 px-3 h-auto border-red-900/50 hover:bg-red-900/20 text-red-400"
                    onClick={(e) => { e.stopPropagation(); handleDeleteReport(report.id); }}
                    isLoading={deletingReportId === report.id}
                    disabled={deletingReportId !== null}
                  >
                    삭제
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <Card className="text-center py-12">
            <h3 className="text-lg font-medium text-text-primary mb-2">저장된 보고서가 없습니다</h3>
            <p className="text-sm text-text-secondary mb-6">진단 완료 후 생성된 보안 보고서를 저장하여 이곳에서 관리하세요.</p>
            <Link href="/scan">
              <Button variant="primary">서버 진단 하러가기</Button>
            </Link>
          </Card>
        )
      )}
    </div>
  );
}

