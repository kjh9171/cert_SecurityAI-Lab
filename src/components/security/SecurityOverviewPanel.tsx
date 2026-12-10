'use client';

import { useState } from 'react';
import Link from '@/lib/router-link';
import { toast } from 'react-hot-toast';
import {
  Activity,
  AlertTriangle,
  ClipboardCheck,
  RefreshCw,
  Server,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useSecurityStore } from '@/store/useSecurityStore';
import { formatDateTime } from '@/lib/security-utils';
import {
  ConfirmDialog,
  EmptyWorkspace,
  KpiCard,
  Panel,
  PrimaryButton,
  ScoreBar,
  SecondaryButton,
  SectionHeader,
} from './ui';

const GRADE_TONE: Record<string, string> = {
  A: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  B: 'bg-sky-50 text-sky-700 border-sky-200',
  C: 'bg-amber-50 text-amber-700 border-amber-200',
  D: 'bg-orange-50 text-orange-700 border-orange-200',
  E: 'bg-red-50 text-red-700 border-red-200',
};

export function SecurityOverviewPanel() {
  const { state, metrics, actions } = useSecurityStore();
  const [resetOpen, setResetOpen] = useState(false);

  const isEmpty = state.assets.length === 0;

  const loadDemo = () => {
    actions.loadDemoData();
    toast.success('데모 데이터를 불러왔습니다.');
  };

  return (
    <>
      <Panel>
        <SectionHeader
          eyebrow="SECURITY WORKSPACE"
          title={isEmpty ? '첫 보안 진단을 시작하세요' : '인프라 보안 운영 현황'}
          description={
            isEmpty
              ? '자산 등록 → 진단 스크립트 실행 → 결과 업로드 순서로 진행하면 대시보드가 자동으로 활성화됩니다.'
              : `최근 동기화 ${formatDateTime(state.lastUpdated)} · ${state.tenant.organizationName}`
          }
          actions={
            <>
              {!isEmpty && (
                <SecondaryButton onClick={() => setResetOpen(true)}>
                  <RefreshCw className="h-3.5 w-3.5" />
                  데이터 초기화
                </SecondaryButton>
              )}
              {isEmpty && (
                <SecondaryButton onClick={loadDemo}>
                  <Sparkles className="h-3.5 w-3.5" />
                  데모 데이터
                </SecondaryButton>
              )}
              <Link href="/assets">
                <PrimaryButton>
                  <Server className="h-3.5 w-3.5" />
                  자산 등록
                </PrimaryButton>
              </Link>
              <Link href="/scan">
                <PrimaryButton className="bg-[#0f172a] hover:bg-[#1e293b]">
                  <Upload className="h-3.5 w-3.5" />
                  진단 시작
                </PrimaryButton>
              </Link>
            </>
          }
        />

        {isEmpty ? (
          <EmptyWorkspace
            icon={<ShieldCheck className="h-6 w-6" />}
            title="아직 등록된 자산이 없습니다"
            description="자산을 등록하고 KISA 진단 스크립트를 실행한 뒤 결과 JSON을 업로드하면 취약점·ISMS-P·위험분석이 한 번에 연결됩니다."
            action={
              <>
                <Link href="/assets">
                  <PrimaryButton>
                    <Server className="h-3.5 w-3.5" />1. 자산 등록
                  </PrimaryButton>
                </Link>
                <Link href="/scan">
                  <SecondaryButton>
                    <Activity className="h-3.5 w-3.5" />2. 스크립트 실행
                  </SecondaryButton>
                </Link>
                <Link href="/scan">
                  <SecondaryButton>
                    <Upload className="h-3.5 w-3.5" />3. 결과 업로드
                  </SecondaryButton>
                </Link>
              </>
            }
          />
        ) : (
          <div className="space-y-5 p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <KpiCard
                label="전체 인프라 평균 보안점수"
                value={`${metrics.averageScore}점`}
                hint={`${metrics.totalAssets}개 자산 평균`}
                icon={<ShieldCheck className="h-4 w-4" />}
              />
              <KpiCard
                label="긴급 미조치 취약점"
                value={`${metrics.openCriticalHigh}건`}
                hint={`Critical ${metrics.bySeverity.CRITICAL} · High ${metrics.bySeverity.HIGH}`}
                icon={<AlertTriangle className="h-4 w-4" />}
                accent="red"
              />
              <KpiCard
                label="ISMS-P 인증 준비율"
                value={`${metrics.ismsReadiness}%`}
                hint={`미이행·부분이행 ${metrics.checklistGaps.length}건`}
                icon={<ClipboardCheck className="h-4 w-4" />}
                accent="amber"
              />
              <KpiCard
                label="관리 대상 자산"
                value={`${metrics.totalAssets}대`}
                hint={`누적 취약점 ${metrics.totalVulnerabilities}건`}
                icon={<Server className="h-4 w-4" />}
                accent="sky"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded-lg border border-[#e2e8f0]">
                <div className="flex items-center justify-between border-b border-[#eef2f6] px-4 py-3">
                  <h3 className="text-[13px] font-semibold text-[#0f172a]">자산별 보안 등급</h3>
                  <Link href="/assets" className="text-[11px] text-emerald-700 hover:underline">
                    자산관리 →
                  </Link>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[12px]">
                    <thead className="bg-[#f8fafc] font-mono text-[9px] uppercase tracking-[0.1em] text-[#64748b]">
                      <tr>
                        <th className="px-4 py-2 font-medium">자산</th>
                        <th className="px-2 py-2 font-medium">OS</th>
                        <th className="px-2 py-2 font-medium">점수</th>
                        <th className="px-2 py-2 font-medium">등급</th>
                        <th className="px-4 py-2 text-right font-medium">최근 진단</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f1f5f9]">
                      {metrics.assetGrades.map(({ asset, grade }) => (
                        <tr key={asset.id} className="hover:bg-[#f8fafc]">
                          <td className="px-4 py-2.5">
                            <p className="font-medium text-[#0f172a]">{asset.hostname}</p>
                            <p className="font-mono text-[10px] text-[#94a3b8]">{asset.ip}</p>
                          </td>
                          <td className="px-2 py-2.5 text-[11px] text-[#475569]">{asset.osType}</td>
                          <td className="w-28 px-2 py-2.5">
                            <ScoreBar score={asset.securityScore} label="" tone={asset.securityScore < 60 ? 'red' : asset.securityScore < 80 ? 'amber' : 'emerald'} />
                          </td>
                          <td className="px-2 py-2.5">
                            <span className={`inline-flex h-6 w-6 items-center justify-center rounded border font-mono text-[11px] font-bold ${GRADE_TONE[grade]}`}>
                              {grade}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-right text-[10px] text-[#94a3b8]">
                            {formatDateTime(asset.lastScanAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-lg border border-[#e2e8f0]">
                <div className="flex items-center justify-between border-b border-[#eef2f6] px-4 py-3">
                  <h3 className="text-[13px] font-semibold text-[#0f172a]">영역별 취약점 분포</h3>
                  <Link href="/reports" className="text-[11px] text-emerald-700 hover:underline">
                    상세 보고서 →
                  </Link>
                </div>
                <div className="space-y-3 p-4">
                  {metrics.categoryDistribution.length === 0 ? (
                    <p className="py-6 text-center text-[12px] text-[#94a3b8]">미조치 취약점이 없습니다.</p>
                  ) : (
                    metrics.categoryDistribution.map((row) => {
                      const max = Math.max(...metrics.categoryDistribution.map((item) => item.count), 1);
                      return (
                        <div key={row.category}>
                          <div className="mb-1 flex items-center justify-between text-[11px]">
                            <span className="text-[#475569]">{row.category}</span>
                            <span className="font-mono font-semibold text-[#0f172a]">{row.count}</span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-[#eef2f6]">
                            <div
                              className="h-full rounded-full bg-emerald-500"
                              style={{ width: `${Math.round((row.count / max) * 100)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
                <div className="border-t border-[#eef2f6] px-4 py-3 text-[11px] text-[#64748b]">
                  수용 기준 초과 위험 <span className="font-semibold text-red-600">{metrics.risksAboveDoa.length}건</span>
                  <span className="mx-1.5 text-[#cbd5e1]">·</span>
                  DoA {state.settings.doaThreshold}점
                </div>
              </div>
            </div>
          </div>
        )}
      </Panel>

      <ConfirmDialog
        open={resetOpen}
        title="워크스페이스 데이터를 초기화할까요?"
        description="등록한 자산, 진단 결과, 위험분석, 체크리스트 상태가 모두 초기 상태로 돌아갑니다. 이 작업은 되돌릴 수 없습니다."
        confirmLabel="초기화"
        onConfirm={() => {
          actions.resetWorkspace();
          toast.success('워크스페이스를 초기화했습니다.');
        }}
        onClose={() => setResetOpen(false)}
      />
    </>
  );
}
