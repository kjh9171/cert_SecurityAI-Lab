'use client';
import { useState, useEffect, Suspense } from 'react';
import { Card } from '@/app/(app)/ui/Card';
import { Button } from '@/app/(app)/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Select } from '@/components/ui/Select';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { PlanUpgradePrompt } from '@/components/monetization/PlanUpgradePrompt';
import { useSession } from 'next-auth/react';
import { ScanSummary } from './components/ScanSummary';

const REMEDIATION_STATUSES = [
  { value: 'PENDING', label: '대기중', color: 'neutral' },
  { value: 'IN_PROGRESS', label: '진행중', color: 'medium' },
  { value: 'COMPLETED', label: '완료', color: 'low' },
  { value: 'ACCEPTED_RISK', label: '위험수용', color: 'high' },
  { value: 'MITIGATED', label: '완화조치', color: 'critical' },
] as const;

function getRemediationBadge(status: string) {
  const config = REMEDIATION_STATUSES.find(s => s.value === status) || REMEDIATION_STATUSES[0];
  return config;
}

interface VulnerabilityFinding {
  vulnerabilityId?: string;
  title?: string;
  description?: string;
  severity?: string;
  evidence?: string;
  remediationStatus?: string;
  remediationNote?: string;
}

interface VulnerabilityFindingsListProps {
  findings: VulnerabilityFinding[];
  updatingRemediation: string | null;
  selectedScanId: string | undefined;
  onUpdateRemediation: (vulnerabilityId: string, scanUploadId: string, newStatus: string, note?: string) => void;
}

function VulnerabilityFindingsList({
  findings,
  updatingRemediation,
  selectedScanId,
  onUpdateRemediation,
}: VulnerabilityFindingsListProps) {
  if (!findings || findings.length === 0) return null;

  return (
    <div className="space-y-2">
      {findings.map((finding, idx) => {
        const sevColor = finding.severity === 'critical' ? 'border-red-900/50 bg-red-900/10'
          : finding.severity === 'high' ? 'border-orange-900/50 bg-orange-900/10'
          : finding.severity === 'medium' ? 'border-yellow-900/50 bg-yellow-900/10'
          : 'border-green-900/50 bg-green-900/10';
        const currentStatus = finding.remediationStatus || 'PENDING';
        const remediationConfig = getRemediationBadge(currentStatus);
        const isUpdating = updatingRemediation === (finding as any).vulnerabilityId;

        return (
          <div key={idx} className={`border rounded-lg p-3 ${sevColor}`}>
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-bold uppercase text-text-secondary">{finding.severity}</span>
                  <span className="text-xs font-bold text-text-primary">{finding.title || '미분류'}</span>
                  <Badge variant={remediationConfig.color as any}>{remediationConfig.label}</Badge>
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
                {/* Remediation Status Selector */}
                <div className="mt-3 pt-3 border-t border-white/10">
                  <div className="flex items-center gap-2 flex-wrap">
                    <label className="text-[10px] font-bold text-text-secondary">조치 상태:</label>
                    <Select
                      value={currentStatus}
                      onValueChange={(value) => onUpdateRemediation(
                        (finding as any).vulnerabilityId || '',
                        selectedScanId || '',
                        value
                      )}
                      disabled={isUpdating}
                      options={REMEDIATION_STATUSES.map(s => ({ value: s.value, label: s.label }))}
                      className="w-full sm:w-48"
                    />
                    {isUpdating && (
                      <span className="text-[10px] text-amber-400 animate-pulse">저장 중...</span>
                    )}
                  </div>
                  {finding.remediationNote && (
                    <p className="text-[10px] text-slate-400 mt-1">
                      메모: {finding.remediationNote}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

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

function ScanResultsContent() {
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  const urlScanId = searchParams?.get('scanId') ?? null;

  // 진단이력 데이터
  const [scans, setScans] = useState<ScanUpload[]>([]);
  // 자산그룹 데이터
  const [assetGroups, setAssetGroups] = useState<AssetGroup[]>([]);
  // 로딩 상태 변수
  const [loading, setLoading] = useState(true);
  // 선택된진단 상태
  const [selectedScan, setSelectedScan] = useState<ScanUpload | null>(null);
  // 조치 상태 업데이트 로딩 상태
  const [updatingRemediation, setUpdatingRemediation] = useState<string | null>(null);

  // 컴포넌트 초기화
  useEffect(() => {
    const initData = async () => {
      setLoading(true);
      await loadScans();
      setLoading(false);
    };
    initData();
  }, []);

  // URL에서 scanId가 있으면 해당 스캔 자동 선택
  useEffect(() => {
    if (urlScanId && scans.length > 0) {
      const targetScan = scans.find((s) => s.id === urlScanId);
      if (targetScan) {
        setSelectedScan(targetScan);
      }
    }
  }, [urlScanId, scans]);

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

  // 조치 상태 업데이트
  const handleUpdateRemediation = async (
    vulnerabilityId: string,
    scanUploadId: string,
    newStatus: string,
    note?: string
  ) => {
    setUpdatingRemediation(vulnerabilityId);
    try {
      const res = await fetch('/api/vulnerabilities/remediation', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vulnerabilityId, remediationStatus: newStatus, remediationNote: note }),
      });
      if (res.ok) {
        // Update local state
        if (selectedScan) {
          const updatedFindings = (selectedScan.findings as Array<Record<string, unknown>>).map((f: Record<string, unknown>) => {
            if ((f as any).vulnerabilityId === vulnerabilityId) {
              return { ...f, remediationStatus: newStatus, remediationNote: note };
            }
            return f;
          });
          setSelectedScan({ ...selectedScan, findings: updatedFindings });
        }
      } else {
        const data = await res.json();
        alert(data.message || '조치 상태 업데이트에 실패했습니다.');
      }
    } catch {
      alert('오류가 발생했습니다.');
    } finally {
      setUpdatingRemediation(null);
    }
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
          onClick={() => setSelectedScan(null)}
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
            <VulnerabilityFindingsList 
              findings={selectedScan.findings as Array<{
                vulnerabilityId?: string;
                title?: string;
                description?: string;
                severity?: string;
                evidence?: string;
                remediationStatus?: string;
                remediationNote?: string;
              }>} 
              updatingRemediation={updatingRemediation}
              selectedScanId={selectedScan?.id}
              onUpdateRemediation={handleUpdateRemediation}
            />
          </Card>
        )}</div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between border-b pb-4 border-slate-700/50">
        <div>
          <h1 className="text-2xl font-bold text-brand-primary">진단 이력</h1>
          <p className="text-sm text-text-secondary mt-1">
            자산별 진단 이력을 확인하고 상세 리포트를 조회합니다.
          </p>
        </div>
        <Link href="/scan">
          <Button variant="primary" className="text-xs py-1.5 h-auto">서버 진단</Button>
        </Link>
      </div>

      {/* 전체 진단 요약 (집계) */}
      {session?.user?.plan === 'FREE' && (
        <PlanUpgradePrompt feature="AI 분석 리포트와 PDF 내보내기" planNeeded="PRO" />
      )}
      <ScanSummary />

      {/* 대시보드 통계 카드 */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-bg-elevated border border-slate-700/50 rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-text-primary">{assetGroups.length}</p>
          <p className="text-[10px] text-text-secondary">등록 자산</p>
        </div>
        <div className="bg-bg-elevated border border-slate-700/50 rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-cyan-400">{scans.length}</p>
          <p className="text-[10px] text-text-secondary">총 진단</p>
        </div>
        <div className="bg-bg-elevated border border-slate-700/50 rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-amber-400">
            {assetGroups.filter(g => g.totalScans > 1).length}
          </p>
          <p className="text-[10px] text-text-secondary">재진단 자산</p>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-text-secondary">로딩 중...</div>
      ) : assetGroups.length > 0 ? (
        <div className="space-y-3">
          {assetGroups.map((group) => {
            const latest = group.latestScan;
            const hasScan = latest && latest.score != null;
            return (
              <div
                key={group.assetId || group.assetName}
                className="bg-bg-elevated border border-slate-700/50 rounded-xl p-4 hover:border-brand-accent/50 transition cursor-pointer"
                onClick={() => latest && setSelectedScan(latest)}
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
      )}
    </div>
  );
}

export default function ScanResults() {
  return (
    <Suspense fallback={<div className="text-center py-12 text-text-secondary">로딩 중...</div>}>
      <ScanResultsContent />
    </Suspense>
  );
}