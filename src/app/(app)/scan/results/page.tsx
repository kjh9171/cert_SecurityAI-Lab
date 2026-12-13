'use client';
import { useState, useEffect, Suspense } from 'react';
import { Card } from '@/app/(app)/ui/Card';
import { Button } from '@/app/(app)/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Select } from '@/components/ui/Select';
import Link from '@/lib/router-link';
import { useSearchParams } from '@/lib/router-navigation';
import { PlanUpgradePrompt } from '@/components/monetization/PlanUpgradePrompt';
import { useSession } from '@/lib/auth-client';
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
        const sevColor = finding.severity === 'critical' ? 'border-[#dc2626]/30'
          : finding.severity === 'high' ? 'border-amber-500/30'
          : finding.severity === 'medium' ? 'border-[#d1d5db]'
          : 'border-emerald-500/30';
        const currentStatus = finding.remediationStatus || 'PENDING';
        const remediationConfig = getRemediationBadge(currentStatus);
        const isUpdating = updatingRemediation === finding.vulnerabilityId;

        return (
          <div key={idx} className={`border p-3 ${sevColor}`}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[12px] uppercase tracking-[0.08em] text-[#7d7d7d]">{finding.severity}</span>
                  <span className="break-keep text-[12px] font-medium text-[#4a4a4a]">{finding.title || '미분류'}</span>
                  <Badge variant={remediationConfig.color}>{remediationConfig.label}</Badge>
                </div>
                {finding.description && (
                  <p className="mt-1 break-keep text-[12px] leading-relaxed text-[#7d7d7d]">{finding.description}</p>
                )}
                {finding.evidence && (
                  <details className="mt-2">
                    <summary className="cursor-pointer font-mono text-[12px] uppercase tracking-[0.08em] text-[#7d7d7d]">근거 보기</summary>
                    <pre className="mt-1 whitespace-pre-wrap border border-[#e2e8f0] bg-black/30 p-2 font-mono text-[12px] leading-relaxed text-[#7d7d7d]">{finding.evidence}</pre>
                  </details>
                )}
                {/* Remediation Status Selector */}
                <div className="mt-3 border-t border-[#e2e8f0] pt-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="font-mono text-[12px] uppercase tracking-[0.08em] text-[#888888]">조치 상태:</label>
                    <Select
                      value={currentStatus}
                      onValueChange={(value) => onUpdateRemediation(
                        finding.vulnerabilityId || '',
                        selectedScanId || '',
                        value
                      )}
                      disabled={isUpdating}
                      options={REMEDIATION_STATUSES.map(s => ({ value: s.value, label: s.label }))}
                      className="w-full sm:w-48"
                    />
                    {isUpdating && (
                      <span className="font-mono text-[12px] uppercase tracking-[0.08em] text-amber-600/80">저장 중...</span>
                    )}
                  </div>
                  {finding.remediationNote && (
                    <p className="mt-1 break-keep text-[12px] text-[#888888]">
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
          const updatedFindings = (selectedScan.findings as VulnerabilityFinding[]).map((f) => {
            if (f.vulnerabilityId === vulnerabilityId) {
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
    if (score == null) return 'text-[#888888]';
    if (score >= 80) return 'text-emerald-600/90';
    if (score >= 60) return 'text-amber-600/90';
    return 'text-[#dc2626]';
  };

  const scoreBg = (score: number | null) => {
    if (score == null) return 'border-[#e2e8f0]';
    if (score >= 80) return 'border-emerald-500/30';
    if (score >= 60) return 'border-amber-500/30';
    return 'border-[#dc2626]/30';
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
      <div className="space-y-6">
        <button
          onClick={() => setSelectedScan(null)}
          className="font-mono text-[12px] uppercase tracking-[0.1em] text-[#737373] transition-colors duration-300 hover:text-[#10b981]"
        >
          ← 결과 내역으로 돌아가기
        </button>

        <Card>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <h2 className="break-keep text-[15px] font-medium text-[#3a3a3a]">
                {selectedScan.originalName}
              </h2>
              <p className="mt-1 font-mono text-[12px] text-[#929292]">
                {formatDate(selectedScan.createdAt)}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-3">
              <Link href="/reports">
                <Button variant="outline" size="sm">
                  보고서 보기
                </Button>
              </Link>
              <Link href="/scan">
                <Button variant="primary" size="sm">
                  새 진단
                </Button>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 sm:gap-3">
            <div className={`border p-4 text-center ${scoreBg(selectedScan.score)}`}>
              <p className={`text-[1.5rem] font-medium leading-none ${scoreColor(selectedScan.score)}`}>
                {selectedScan.score ?? '-'}
              </p>
              <p className="mt-1 font-mono text-[12px] uppercase tracking-[0.06em] text-[#888888]">보안 점수</p>
            </div>
            <div className="border border-[#dc2626]/30 p-4 text-center">
              <p className="text-[1.5rem] font-medium leading-none text-[#dc2626]">{selectedScan.critical}</p>
              <p className="mt-1 font-mono text-[12px] uppercase tracking-[0.06em] text-[#888888]">치명</p>
            </div>
            <div className="border border-amber-500/30 p-4 text-center">
              <p className="text-[1.5rem] font-medium leading-none text-amber-600/90">{selectedScan.high}</p>
              <p className="mt-1 font-mono text-[12px] uppercase tracking-[0.06em] text-[#888888]">높음</p>
            </div>
            <div className="border border-[#d1d5db] p-4 text-center">
              <p className="text-[1.5rem] font-medium leading-none text-[#555555]">{selectedScan.medium}</p>
              <p className="mt-1 font-mono text-[12px] uppercase tracking-[0.06em] text-[#888888]">보통</p>
            </div>
            <div className="border border-emerald-500/30 p-4 text-center">
              <p className="text-[1.5rem] font-medium leading-none text-emerald-600/90">{selectedScan.low}</p>
              <p className="mt-1 font-mono text-[12px] uppercase tracking-[0.06em] text-[#888888]">낮음</p>
            </div>
          </div>
        </Card>

        {selectedScan.findings && (selectedScan.findings as Array<Record<string, unknown>>).length > 0 && (
          <Card>
            <h3 className="mb-3 font-mono text-[12px] uppercase tracking-[0.12em] text-[#6b6b6b]">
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
    <div className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-[#e2e8f0] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="mb-2 flex items-center gap-2 font-mono text-[12px] uppercase tracking-[0.16em] text-[#737373]">
            <span aria-hidden className="inline-block h-[3px] w-[3px] bg-[#acacac]" />
            Scan Results
          </p>
          <h1 className="break-keep text-[1.6rem] font-semibold leading-tight tracking-[-0.03em] text-[#1a1a1a]">진단 이력</h1>
          <p className="mt-1 break-keep text-[12px] text-[#737373]">
            자산별 진단 이력을 확인하고 상세 리포트를 조회합니다.
          </p>
        </div>
        <Link href="/scan">
          <Button variant="primary" size="sm">서버 진단</Button>
        </Link>
      </div>

      {/* 전체 진단 요약 (집계) */}
      {session?.user?.plan === 'FREE' && (
        <PlanUpgradePrompt feature="AI 분석 리포트와 PDF 내보내기" planNeeded="PRO" />
      )}
      <ScanSummary />

      {/* 대시보드 통계 카드 */}
      <div className="grid grid-cols-3 gap-3">
        <div className="border border-[#e2e8f0] p-4 text-center">
          <p className="text-[1.5rem] font-medium leading-none text-[#3a3a3a]">{assetGroups.length}</p>
          <p className="mt-1 font-mono text-[12px] uppercase tracking-[0.06em] text-[#888888]">등록 자산</p>
        </div>
        <div className="border border-[#e2e8f0] p-4 text-center">
          <p className="text-[1.5rem] font-medium leading-none text-[#555555]">{scans.length}</p>
          <p className="mt-1 font-mono text-[12px] uppercase tracking-[0.06em] text-[#888888]">총 진단</p>
        </div>
        <div className="border border-[#e2e8f0] p-4 text-center">
          <p className="text-[1.5rem] font-medium leading-none text-amber-600/80">
            {assetGroups.filter(g => g.totalScans > 1).length}
          </p>
          <p className="mt-1 font-mono text-[12px] uppercase tracking-[0.06em] text-[#888888]">재진단 자산</p>
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">로딩 중...</div>
      ) : assetGroups.length > 0 ? (
        <div className="space-y-3">
          {assetGroups.map((group) => {
            const latest = group.latestScan;
            const hasScan = latest && latest.score != null;
            return (
              <div
                key={group.assetId || group.assetName}
                className="cursor-pointer border border-[#e2e8f0] bg-white p-4 transition-colors duration-300 hover:border-[#10b981]/50"
                onClick={() => latest && setSelectedScan(latest)}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-4">
                    <div className={`flex h-14 w-14 shrink-0 items-center justify-center border ${scoreBg(latest?.score ?? null)}`}>
                      <span className={`text-[15px] font-medium ${scoreColor(latest?.score ?? null)}`}>
                        {hasScan ? latest!.score : '-'}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="break-keep text-[12px] font-medium text-[#4a4a4a]">{group.assetName}</h3>
                        {group.totalScans > 1 && (
                          <span className="border border-[#d9dde3] px-1.5 py-0.5 font-mono text-[12px] uppercase tracking-[0.06em] text-[#737373]">
                            {group.totalScans}회 진단
                          </span>
                        )}
                      </div>
                      <p className="mt-1 font-mono text-[12px] text-[#929292]">
                        최초: {group.firstScan ? formatDate(group.firstScan.createdAt) : '-'} · 최신: {latest ? formatDate(latest.createdAt) : '-'}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-4">
                    {group.improvement && (
                      <div className="text-right">
                        <p className={`font-mono text-[12px] ${group.improvement.score >= 0 ? 'text-emerald-600/90' : 'text-[#dc2626]'}`}>
                          {group.improvement.score >= 0 ? '+' : ''}{group.improvement.score}점
                        </p>
                        <p className="font-mono text-[12px] uppercase tracking-[0.06em] text-[#929292]">개선</p>
                      </div>
                    )}
                    <div className="hidden items-center gap-2 font-mono text-[12px] sm:flex">
                      {latest && latest.critical > 0 && <span className="text-[#dc2626]">C:{latest.critical}</span>}
                      {latest && latest.high > 0 && <span className="text-amber-600/90">H:{latest.high}</span>}
                    </div>
                    <span className="font-mono text-[12px] uppercase tracking-[0.08em] text-[#7d7d7d]">상세 →</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <Card className="py-12 text-center">
          <h3 className="mb-2 break-keep text-[13px] font-medium text-[#555555]">진단 결과가 없습니다</h3>
          <p className="mb-6 break-keep text-[12px] text-[#888888]">서버 진단을 수행하고 결과를 확인하세요.</p>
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
    <Suspense fallback={<div className="text-center py-12 text-[#737373]">로딩 중...</div>}>
      <ScanResultsContent />
    </Suspense>
  );
}