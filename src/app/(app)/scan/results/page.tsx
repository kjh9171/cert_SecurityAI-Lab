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
        const sevColor = finding.severity === 'critical' ? 'border-[#e5484d]/30'
          : finding.severity === 'high' ? 'border-amber-500/30'
          : finding.severity === 'medium' ? 'border-white/20'
          : 'border-emerald-500/30';
        const currentStatus = finding.remediationStatus || 'PENDING';
        const remediationConfig = getRemediationBadge(currentStatus);
        const isUpdating = updatingRemediation === finding.vulnerabilityId;

        return (
          <div key={idx} className={`border p-3 ${sevColor}`}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-white/35">{finding.severity}</span>
                  <span className="break-keep text-[12px] font-medium text-white/70">{finding.title || '미분류'}</span>
                  <Badge variant={remediationConfig.color}>{remediationConfig.label}</Badge>
                </div>
                {finding.description && (
                  <p className="mt-1 break-keep text-[11px] leading-relaxed text-white/35">{finding.description}</p>
                )}
                {finding.evidence && (
                  <details className="mt-2">
                    <summary className="cursor-pointer font-mono text-[9px] uppercase tracking-[0.08em] text-white/35">근거 보기</summary>
                    <pre className="mt-1 whitespace-pre-wrap border border-white/[0.08] bg-black/30 p-2 font-mono text-[10px] leading-relaxed text-white/35">{finding.evidence}</pre>
                  </details>
                )}
                {/* Remediation Status Selector */}
                <div className="mt-3 border-t border-white/[0.08] pt-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="font-mono text-[9px] uppercase tracking-[0.08em] text-white/30">조치 상태:</label>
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
                      <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-amber-400/80">저장 중...</span>
                    )}
                  </div>
                  {finding.remediationNote && (
                    <p className="mt-1 break-keep text-[10px] text-white/30">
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
    if (score == null) return 'text-white/30';
    if (score >= 80) return 'text-emerald-400/90';
    if (score >= 60) return 'text-amber-400/90';
    return 'text-[#f87171]';
  };

  const scoreBg = (score: number | null) => {
    if (score == null) return 'border-white/[0.08]';
    if (score >= 80) return 'border-emerald-500/30';
    if (score >= 60) return 'border-amber-500/30';
    return 'border-[#e5484d]/30';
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
          className="font-mono text-[10px] uppercase tracking-[0.1em] text-white/40 transition-colors duration-300 hover:text-white"
        >
          ← 결과 내역으로 돌아가기
        </button>

        <Card>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <h2 className="break-keep text-[15px] font-medium text-white/80">
                {selectedScan.originalName}
              </h2>
              <p className="mt-1 font-mono text-[10px] text-white/25">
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
              <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.06em] text-white/30">보안 점수</p>
            </div>
            <div className="border border-[#e5484d]/30 p-4 text-center">
              <p className="text-[1.5rem] font-medium leading-none text-[#f87171]">{selectedScan.critical}</p>
              <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.06em] text-white/30">치명</p>
            </div>
            <div className="border border-amber-500/30 p-4 text-center">
              <p className="text-[1.5rem] font-medium leading-none text-amber-400/90">{selectedScan.high}</p>
              <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.06em] text-white/30">높음</p>
            </div>
            <div className="border border-white/20 p-4 text-center">
              <p className="text-[1.5rem] font-medium leading-none text-white/60">{selectedScan.medium}</p>
              <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.06em] text-white/30">보통</p>
            </div>
            <div className="border border-emerald-500/30 p-4 text-center">
              <p className="text-[1.5rem] font-medium leading-none text-emerald-400/90">{selectedScan.low}</p>
              <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.06em] text-white/30">낮음</p>
            </div>
          </div>
        </Card>

        {selectedScan.findings && (selectedScan.findings as Array<Record<string, unknown>>).length > 0 && (
          <Card>
            <h3 className="mb-3 font-mono text-[10px] uppercase tracking-[0.12em] text-white/45">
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
      <div className="flex flex-col gap-3 border-b border-white/[0.08] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="mb-2 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-white/40">
            <span aria-hidden className="inline-block h-[3px] w-[3px] bg-white/50" />
            Scan Results
          </p>
          <h1 className="break-keep text-[1.6rem] font-semibold leading-tight tracking-[-0.03em] text-[#ededef]">진단 이력</h1>
          <p className="mt-1 break-keep text-[12px] text-white/40">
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
        <div className="border border-white/[0.08] p-4 text-center">
          <p className="text-[1.5rem] font-medium leading-none text-white/80">{assetGroups.length}</p>
          <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.06em] text-white/30">등록 자산</p>
        </div>
        <div className="border border-white/[0.08] p-4 text-center">
          <p className="text-[1.5rem] font-medium leading-none text-white/60">{scans.length}</p>
          <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.06em] text-white/30">총 진단</p>
        </div>
        <div className="border border-white/[0.08] p-4 text-center">
          <p className="text-[1.5rem] font-medium leading-none text-amber-400/80">
            {assetGroups.filter(g => g.totalScans > 1).length}
          </p>
          <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.06em] text-white/30">재진단 자산</p>
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center font-mono text-[10px] uppercase tracking-[0.14em] text-white/30">로딩 중...</div>
      ) : assetGroups.length > 0 ? (
        <div className="space-y-3">
          {assetGroups.map((group) => {
            const latest = group.latestScan;
            const hasScan = latest && latest.score != null;
            return (
              <div
                key={group.assetId || group.assetName}
                className="cursor-pointer border border-white/[0.08] bg-[#111114] p-4 transition-colors duration-300 hover:border-white/25"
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
                        <h3 className="break-keep text-[12px] font-medium text-white/70">{group.assetName}</h3>
                        {group.totalScans > 1 && (
                          <span className="border border-white/15 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.06em] text-white/40">
                            {group.totalScans}회 진단
                          </span>
                        )}
                      </div>
                      <p className="mt-1 font-mono text-[10px] text-white/25">
                        최초: {group.firstScan ? formatDate(group.firstScan.createdAt) : '-'} · 최신: {latest ? formatDate(latest.createdAt) : '-'}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-4">
                    {group.improvement && (
                      <div className="text-right">
                        <p className={`font-mono text-[11px] ${group.improvement.score >= 0 ? 'text-emerald-400/90' : 'text-[#f87171]'}`}>
                          {group.improvement.score >= 0 ? '+' : ''}{group.improvement.score}점
                        </p>
                        <p className="font-mono text-[9px] uppercase tracking-[0.06em] text-white/25">개선</p>
                      </div>
                    )}
                    <div className="hidden items-center gap-2 font-mono text-[10px] sm:flex">
                      {latest && latest.critical > 0 && <span className="text-[#f87171]">C:{latest.critical}</span>}
                      {latest && latest.high > 0 && <span className="text-amber-400/90">H:{latest.high}</span>}
                    </div>
                    <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-white/35">상세 →</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <Card className="py-12 text-center">
          <h3 className="mb-2 break-keep text-[13px] font-medium text-white/60">진단 결과가 없습니다</h3>
          <p className="mb-6 break-keep text-[11px] text-white/30">서버 진단을 수행하고 결과를 확인하세요.</p>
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
    <Suspense fallback={<div className="text-center py-12 text-white/40">로딩 중...</div>}>
      <ScanResultsContent />
    </Suspense>
  );
}