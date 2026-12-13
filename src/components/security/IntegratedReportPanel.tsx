'use client';

import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-hot-toast';
import { Download, FileBarChart, Printer } from 'lucide-react';
import { useSecurityStore } from '@/store/useSecurityStore';
import { useServerChecklist } from './useServerChecklist';
import { fetchServerRisks, fetchServerVulnerabilities } from '@/lib/security-server';
import type { RiskItem, VulnerabilityItem } from '@/types/security';
import {
  averageAssetScore,
  calculateIsmsReadiness,
  countOpenBySeverity,
  downloadTextFile,
  formatDateTime,
  riskLevel,
  riskLevelLabel,
} from '@/lib/security-utils';
import { Panel, PrimaryButton, SectionHeader, SecondaryButton } from './ui';

function mdCell(value: string): string {
  return value.replace(/\|/g, '\\|').replace(/\n/g, ' ').slice(0, 300);
}

export function IntegratedReportPanel() {
  const { state, metrics } = useSecurityStore();
  const { items: checklist, serverMode: checklistServerMode } = useServerChecklist();
  const [serverVulns, setServerVulns] = useState<VulnerabilityItem[] | null>(null);
  const [serverRisks, setServerRisks] = useState<RiskItem[] | null>(null);
  const tenantId = state.tenant.tenantId;
  const organizationId = state.tenant.organizationId;

  useEffect(() => {
    if (tenantId === 'tenant_guest') return;
    let cancelled = false;
    const ctx = { tenantId, organizationId };
    fetchServerVulnerabilities(ctx)
      .then((rows) => { if (!cancelled) setServerVulns(rows); })
      .catch(() => { if (!cancelled) setServerVulns(null); });
    fetchServerRisks(ctx)
      .then((rows) => { if (!cancelled) setServerRisks(rows); })
      .catch(() => { if (!cancelled) setServerRisks(null); });
    return () => { cancelled = true; };
  }, [tenantId, organizationId]);

  // 서버 정규화 모델이 소스별로 1차 우선, 실패한 소스만 스토어로 폴백한다.
  const vulnerabilities = serverVulns ?? state.vulnerabilities;
  const risks = serverRisks ?? state.risks;
  const checklistGaps = checklist.filter((item) => item.status === 'N' || item.status === 'P');
  const openCriticalHigh = vulnerabilities.filter(
    (item) => item.status === 'VULNERABLE' && (item.severity === 'CRITICAL' || item.severity === 'HIGH'),
  ).length;
  const risksAboveDoa = risks.filter((risk) => risk.dor > state.settings.doaThreshold).length;

  const generatedAt = useMemo(() => new Date(), []);
  const severity = countOpenBySeverity(vulnerabilities);
  const readiness = calculateIsmsReadiness(checklist);
  const average = averageAssetScore(state.assets);

  const buildMarkdown = (): string => {
    const assetRows = state.assets
      .map((asset) => `| ${mdCell(asset.hostname)} | ${mdCell(asset.ip)} | ${asset.osType} | ${mdCell(asset.environment)} | ${asset.securityScore} | ${formatDateTime(asset.lastScanAt)} |`)
      .join('\n');
    const vulnRows = vulnerabilities
      .slice()
      .sort((a, b) => b.detectedAt.localeCompare(a.detectedAt))
      .map((vuln) => {
        const asset = state.assets.find((item) => item.id === vuln.assetId);
        return `| ${vuln.code} | ${mdCell(vuln.title)} | ${mdCell(asset?.hostname ?? vuln.category ?? '-')} | ${vuln.severity} | ${vuln.status} |`;
      })
      .join('\n');
    const gapRows = checklistGaps
      .map((item) => `| ${item.controlNo} | ${mdCell(item.title)} | ${item.status} | ${item.riskScore} | ${mdCell(item.actionPlan || '-')} |`)
      .join('\n');
    const riskRows = risks
      .map((risk) => {
        const asset = state.assets.find((item) => item.id === risk.assetId);
        return `| ${mdCell(risk.title)} | ${mdCell(asset?.hostname ?? '-')} | ${risk.assetValue} | ${risk.threatLikelihood} | ${risk.dor} | ${riskLevelLabel(riskLevel(risk.dor))} | ${mdCell(risk.treatmentPlan || '-')} |`;
      })
      .join('\n');
    const assetReadinessRows = checklistServerMode ? [] : metrics.assetReadiness
      .map((row) => `| ${mdCell(row.asset.hostname)} | ${row.readiness}% | ${row.gaps} | ${row.linkedControls} |`)
      .join('\n');

    return `# ${state.tenant.organizationName} 보안 진단 통합 보고서

- 생성일: ${generatedAt.toLocaleString('ko-KR')}
- 테넌트 ID: ${state.tenant.tenantId}
- 조직 ID: ${state.tenant.organizationId}
- 요금제: ${state.tenant.plan}

## 1. 경영진 요약

| 지표 | 값 |
|---|---|
| 전체 인프라 평균 보안점수 | ${average}점 |
| 관리 대상 자산 | ${state.assets.length}대 |
| 긴급 미조치 취약점 (Critical/High) | ${openCriticalHigh}건 |
| ISMS-P 인증 준비율 | ${readiness}% |
| DoA 초과 위험 | ${risksAboveDoa}건 |

- 치명 ${severity.CRITICAL}건 · 높음 ${severity.HIGH}건 · 보통 ${severity.MEDIUM}건 · 낮음 ${severity.LOW}건
- 미이행·부분이행 통제항목 ${checklistGaps.length}건
- 승인 대기 ${metrics.pendingApprovals}건

## 2. 자산 현황

| 호스트명 | IP | OS | 환경 | 점수 | 최근 진단 |
|---|---|---|---|---|---|
${assetRows || '| - | - | - | - | - | - |'}

## 3. 기술적 취약점 진단 결과

| 코드 | 항목 | 자산 | 심각도 | 상태 |
|---|---|---|---|---|
${vulnRows || '| - | - | - | - | - |'}

## 4. ISMS-P 이행률 및 갭 분석

준비율: **${readiness}%**

| 자산 | 이행률 | 갭 | 연결 통제 |
|---|---|---|---|
${assetReadinessRows || '| - | - | - | - |'}

| 통제번호 | 통제항목 | 상태 | 위험도 | 보완 대책 |
|---|---|---|---|---|
${gapRows || '| - | - | - | - | - |'}

## 5. 위험평가 결과

| 위험 시나리오 | 자산 | 가치 | 가능성 | DoR | 등급 | 처리계획 |
|---|---|---|---|---|---|---|
${riskRows || '| - | - | - | - | - | - | - |'}

---
본 보고서는 CERT SecurityAI Lab 보안 워크스페이스에서 자동 생성되었습니다.
`;
  };

  const downloadMarkdown = () => {
    const filename = `CERT_통합보고서_${new Date().toISOString().slice(0, 10)}.md`;
    downloadTextFile(filename, buildMarkdown(), 'text/markdown;charset=utf-8');
    toast.success('Markdown 보고서를 다운로드했습니다.');
  };

  const printReport = () => {
    window.print();
  };

  return (
    <Panel className="print:border-0 print:shadow-none">
      <div className="print:hidden">
        <SectionHeader
          eyebrow="INTEGRATED REPORT"
          title="통합보고서"
          description="경영진 요약, 자산, 취약점, ISMS-P 이행률, 위험평가를 하나의 문서로 자동 취합합니다."
          actions={
            <>
              <SecondaryButton onClick={downloadMarkdown}>
                <Download className="h-3.5 w-3.5" />
                Markdown 다운로드
              </SecondaryButton>
              <PrimaryButton onClick={printReport}>
                <Printer className="h-3.5 w-3.5" />
                PDF 출력 / 인쇄
              </PrimaryButton>
            </>
          }
        />
      </div>

      <article id="integrated-report-print" className="print-report mx-auto max-w-[900px] px-4 py-6 print:max-w-none print:px-0 print:py-0">
        <header className="border-b-2 text-primary pb-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-mono text-[12px] uppercase tracking-[0.2em] text-safe">CERT SECURITY AI LAB</p>
              <h1 className="mt-1 text-[22px] font-bold tracking-[-0.03em] text-primary">
                보안 진단 통합 보고서
              </h1>
              <p className="mt-1 text-[12px] text-secondary">{state.tenant.organizationName}</p>
            </div>
            <div className="text-right text-[12px] text-secondary">
              <p>생성일 {generatedAt.toLocaleString('ko-KR')}</p>
              <p className="mt-0.5 font-mono">TENANT {state.tenant.tenantId.slice(0, 26)}</p>
              <p className="font-mono">PLAN {state.tenant.plan}</p>
            </div>
          </div>
        </header>

        <section className="mt-5">
          <h2 className="border-l-4 border-emerald-500 pl-2 text-[14px] font-bold text-primary">1. 경영진 요약</h2>
          <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-4">
            {[
              { label: '평균 보안점수', value: `${average}점` },
              { label: '긴급 미조치', value: `${openCriticalHigh}건` },
              { label: 'ISMS-P 이행률', value: `${readiness}%` },
              { label: '관리 자산', value: `${state.assets.length}대` },
            ].map((kpi) => (
              <div key={kpi.label} className="rounded-md border border-default bg-base p-2.5 print:bg-white">
                <p className="text-[12px] uppercase tracking-[0.08em] text-secondary">{kpi.label}</p>
                <p className="mt-1 text-[18px] font-semibold text-primary">{kpi.value}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 break-keep text-[12px] leading-5 text-secondary">
            본 보고서는 <strong>{state.tenant.organizationName}</strong> 의 보안 워크스페이스 데이터를 기준으로 생성되었습니다.
            평균 보안점수 <strong>{average}점</strong>, 긴급 미조치 취약점 <strong>{openCriticalHigh}건</strong>,
            ISMS-P 이행률 <strong>{readiness}%</strong>, 위험 수용 기준(DoA {state.settings.doaThreshold}점) 초과 위험{' '}
            <strong>{risksAboveDoa}건</strong>입니다.
          </p>
        </section>

        <section className="mt-5">
          <h2 className="border-l-4 border-emerald-500 pl-2 text-[14px] font-bold text-primary">2. 자산 현황</h2>
          <table className="mt-2 w-full border-collapse text-left text-[12px]">
            <thead>
              <tr className="bg-elevated text-secondary print:bg-elevated">
                <th className="border border-default px-2 py-1.5 font-semibold">호스트명</th>
                <th className="border border-default px-2 py-1.5 font-semibold">IP</th>
                <th className="border border-default px-2 py-1.5 font-semibold">OS</th>
                <th className="border border-default px-2 py-1.5 font-semibold">환경</th>
                <th className="border border-default px-2 py-1.5 font-semibold">점수</th>
              </tr>
            </thead>
            <tbody>
              {state.assets.map((asset) => (
                <tr key={asset.id}>
                  <td className="border border-default px-2 py-1.5">{asset.hostname}</td>
                  <td className="border border-default px-2 py-1.5 font-mono">{asset.ip}</td>
                  <td className="border border-default px-2 py-1.5">{asset.osType}</td>
                  <td className="border border-default px-2 py-1.5">{asset.environment}</td>
                  <td className="border border-default px-2 py-1.5 font-mono font-semibold">{asset.securityScore}</td>
                </tr>
              ))}
              {state.assets.length === 0 && (
                <tr>
                  <td colSpan={5} className="border border-default px-2 py-3 text-center text-accent">등록된 자산이 없습니다.</td>
                </tr>
              )}
            </tbody>
          </table>
        </section>

        <section className="mt-5">
          <h2 className="border-l-4 border-emerald-500 pl-2 text-[14px] font-bold text-primary">3. 기술적 취약점 진단 결과</h2>
          <p className="mt-1.5 text-[12px] text-secondary">
            치명 {severity.CRITICAL} · 높음 {severity.HIGH} · 보통 {severity.MEDIUM} · 낮음 {severity.LOW} (미조치 기준)
          </p>
          <table className="mt-2 w-full border-collapse text-left text-[12px]">
            <thead>
              <tr className="bg-elevated text-secondary">
                <th className="border border-default px-2 py-1.5 font-semibold">코드</th>
                <th className="border border-default px-2 py-1.5 font-semibold">항목</th>
                <th className="border border-default px-2 py-1.5 font-semibold">자산</th>
                <th className="border border-default px-2 py-1.5 font-semibold">심각도</th>
                <th className="border border-default px-2 py-1.5 font-semibold">상태</th>
              </tr>
            </thead>
            <tbody>
              {vulnerabilities.slice(0, 20).map((vuln) => (
                <tr key={vuln.id}>
                  <td className="border border-default px-2 py-1.5 font-mono">{vuln.code}</td>
                  <td className="border border-default px-2 py-1.5">{vuln.title}</td>
                  <td className="border border-default px-2 py-1.5">{state.assets.find((asset) => asset.id === vuln.assetId)?.hostname ?? vuln.category ?? '-'}</td>
                  <td className="border border-default px-2 py-1.5">{vuln.severity}</td>
                  <td className="border border-default px-2 py-1.5">{vuln.status}</td>
                </tr>
              ))}
              {vulnerabilities.length === 0 && (
                <tr>
                  <td colSpan={5} className="border border-default px-2 py-3 text-center text-accent">진단 결과가 없습니다.</td>
                </tr>
              )}
            </tbody>
          </table>
        </section>

        <section className="mt-5">
          <h2 className="border-l-4 border-emerald-500 pl-2 text-[14px] font-bold text-primary">4. ISMS-P 이행률 및 갭 분석</h2>
          <div className="mt-2 rounded-md border border-default bg-base p-2.5 print:bg-white">
            <p className="text-[12px] text-secondary">
              ISMS-P 이행률 <strong className="text-primary">{readiness}%</strong> · 미이행·부분이행{' '}
              <strong className="text-primary">{checklistGaps.length}건</strong>
            </p>
          </div>
          {!checklistServerMode && metrics.assetReadiness.length > 0 && (
            <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
              {metrics.assetReadiness.map((row) => (
                <div key={row.asset.id} className="rounded-md border border-default px-2.5 py-2">
                  <p className="truncate text-[12px] font-semibold text-primary">{row.asset.hostname}</p>
                  <p className="mt-0.5 text-[12px] text-secondary">
                    이행률 {row.readiness}% · 갭 {row.gaps} · 연결 {row.linkedControls}
                  </p>
                </div>
              ))}
            </div>
          )}
          <table className="mt-2 w-full border-collapse text-left text-[12px]">
            <thead>
              <tr className="bg-elevated text-secondary">
                <th className="border border-default px-2 py-1.5 font-semibold">통제번호</th>
                <th className="border border-default px-2 py-1.5 font-semibold">통제항목</th>
                <th className="border border-default px-2 py-1.5 font-semibold">상태</th>
                <th className="border border-default px-2 py-1.5 font-semibold">보완 대책</th>
              </tr>
            </thead>
            <tbody>
              {checklistGaps.slice(0, 20).map((item) => (
                <tr key={item.id}>
                  <td className="border border-default px-2 py-1.5 font-mono">{item.controlNo}</td>
                  <td className="border border-default px-2 py-1.5">{item.title}</td>
                  <td className="border border-default px-2 py-1.5">{item.status}</td>
                  <td className="border border-default px-2 py-1.5">{item.actionPlan || '-'}</td>
                </tr>
              ))}
              {checklistGaps.length === 0 && (
                <tr>
                  <td colSpan={4} className="border border-default px-2 py-3 text-center text-accent">미이행·부분이행 항목이 없습니다.</td>
                </tr>
              )}
            </tbody>
          </table>
        </section>

        <section className="mt-5">
          <h2 className="border-l-4 border-emerald-500 pl-2 text-[14px] font-bold text-primary">5. 위험평가 결과</h2>
          <table className="mt-2 w-full border-collapse text-left text-[12px]">
            <thead>
              <tr className="bg-elevated text-secondary">
                <th className="border border-default px-2 py-1.5 font-semibold">위험 시나리오</th>
                <th className="border border-default px-2 py-1.5 font-semibold">자산</th>
                <th className="border border-default px-2 py-1.5 font-semibold">위험도(DoR)</th>
                <th className="border border-default px-2 py-1.5 font-semibold">등급</th>
                <th className="border border-default px-2 py-1.5 font-semibold">처리계획</th>
              </tr>
            </thead>
            <tbody>
              {risks.map((risk) => (
                <tr key={risk.id}>
                  <td className="border border-default px-2 py-1.5">{risk.title}</td>
                  <td className="border border-default px-2 py-1.5">{state.assets.find((asset) => asset.id === risk.assetId)?.hostname ?? '-'}</td>
                  <td className="border border-default px-2 py-1.5 font-mono font-semibold">{risk.dor}</td>
                  <td className="border border-default px-2 py-1.5">{riskLevelLabel(riskLevel(risk.dor))}</td>
                  <td className="border border-default px-2 py-1.5">{risk.treatmentPlan || '-'}</td>
                </tr>
              ))}
              {risks.length === 0 && (
                <tr>
                  <td colSpan={5} className="border border-default px-2 py-3 text-center text-accent">등록된 위험이 없습니다.</td>
                </tr>
              )}
            </tbody>
          </table>
        </section>

        <footer className="mt-6 flex items-center justify-between border-t border-default pt-2 text-[12px] text-accent">
          <span className="flex items-center gap-1">
            <FileBarChart className="h-3 w-3" />
            CERT SecurityAI Lab · Integrated Security Report
          </span>
          <span>{generatedAt.toISOString()}</span>
        </footer>
      </article>
    </Panel>
  );
}
