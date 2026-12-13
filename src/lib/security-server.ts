/**
 * 서버 정규화 API 클라이언트 (위험·Gap·취약점).
 * 패널이 useSecurityStore(localStorage) 대신 서버 모델을 1차 소스로 읽고,
 * 실패(미로그인/플랜 제한 등)하면 스토어로 폴백할 수 있게 한다.
 * 응답 DTO → 클라이언트 타입 변환은 security-converters가 담당한다.
 */

import {
  clientChecklistToGapPayload,
  clientRiskToServer,
  serverGapToChecklistItem,
  serverRiskToClient,
  serverVulnerabilityToClient,
  type ServerGapItemRow,
  type ServerRiskRow,
  type ServerVulnerabilityRow,
  type ConvertContext,
} from '@/lib/security-converters';
import type { IsmsChecklistItem, RiskItem, VulnerabilityItem } from '@/types/security';

async function readJson(response: Response): Promise<Record<string, unknown>> {
  const data = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  if (!response.ok) {
    const message = typeof data?.message === 'string' ? data.message : `HTTP ${response.status}`;
    throw new Error(message);
  }
  return data ?? {};
}

function tenantContext(userId: string, organizationId?: string | null): ConvertContext {
  return { tenantId: `tenant_${userId}`, organizationId: organizationId ? `org_${organizationId}` : `org_${userId}` };
}

// ---------------------------------------------------------------------------
// 위험평가 (/api/grc/risk)
// ---------------------------------------------------------------------------

export async function fetchServerRisks(ctx: ConvertContext): Promise<RiskItem[]> {
  const response = await fetch('/api/grc/risk', { credentials: 'include' });
  const data = await readJson(response);
  const items = Array.isArray(data.items) ? (data.items as ServerRiskRow[]) : [];
  return items.map((row) => serverRiskToClient(row, ctx));
}

export async function createServerRisk(item: RiskItem): Promise<void> {
  const response = await fetch('/api/grc/risk', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(clientRiskToServer(item)),
  });
  await readJson(response);
}

export async function updateServerRisk(id: string, patch: Partial<RiskItem>): Promise<void> {
  const response = await fetch(`/api/grc/risk/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...(patch.status !== undefined
        ? { status: patch.status === 'ACCEPTED' ? 'ACCEPTED' : patch.status === 'MITIGATED' ? 'MITIGATED' : 'OPEN' }
        : {}),
      ...(patch.treatmentPlan !== undefined || patch.owner !== undefined
        ? { note: [patch.owner ? `담당자: ${patch.owner}` : '', patch.treatmentPlan ?? ''].filter(Boolean).join('\n') || null }
        : {}),
    }),
  });
  await readJson(response);
}

export async function deleteServerRisk(id: string): Promise<void> {
  const response = await fetch(`/api/grc/risk/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    credentials: 'include',
  });
  await readJson(response);
}

// ---------------------------------------------------------------------------
// Gap/체크리스트 (/api/gap)
// ---------------------------------------------------------------------------

export async function fetchServerChecklist(ctx: ConvertContext, year?: number): Promise<IsmsChecklistItem[]> {
  const query = year ? `?year=${year}` : '';
  const response = await fetch(`/api/gap${query}`, { credentials: 'include' });
  const data = await readJson(response);
  const items = Array.isArray(data.items) ? (data.items as ServerGapItemRow[]) : [];
  return items.map((row) => serverGapToChecklistItem(row, ctx));
}

export async function saveServerChecklistItem(item: IsmsChecklistItem): Promise<void> {
  const response = await fetch('/api/gap', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(clientChecklistToGapPayload(item)),
  });
  await readJson(response);
}

// ---------------------------------------------------------------------------
// 취약점 (/api/vulnerabilities)
// ---------------------------------------------------------------------------

export async function fetchServerVulnerabilities(
  ctx: ConvertContext & { assetIdByName?: Map<string, string> },
): Promise<VulnerabilityItem[]> {
  const response = await fetch('/api/vulnerabilities', { credentials: 'include' });
  const data = await readJson(response);
  const rows = Array.isArray(data.vulnerabilities) ? (data.vulnerabilities as ServerVulnerabilityRow[]) : [];
  return rows.map((row) => serverVulnerabilityToClient(row, ctx));
}

/** 조치 상태만 서버에 반영한다 (COMPLETED 등). 실패 시 예외를 던진다. */
export async function updateServerVulnerabilityRemediation(id: string, remediationStatus: string, note?: string): Promise<void> {
  const response = await fetch('/api/vulnerabilities/remediation', {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ vulnerabilityId: id, remediationStatus, ...(note ? { remediationNote: note } : {}) }),
  });
  await readJson(response);
}

/** 서버 자산 목록 (위험 등록 시 서버 자산 cuid 선택용) */
export async function fetchServerAssets(): Promise<Array<{ id: string; name: string; address: string }>> {
  const response = await fetch('/api/assets', { credentials: 'include' });
  const data = await readJson(response);
  const rows = Array.isArray(data.assets) ? (data.assets as Array<Record<string, unknown>>) : [];
  return rows.map((row) => ({
    id: String(row.id ?? ''),
    name: String(row.name ?? row.hostname ?? ''),
    address: String(row.address ?? row.ip ?? ''),
  }));
}

/** 패널 폴백 판단용: 현재 사용자 컨텍스트를 만든다. */
export function buildConvertContext(userId: string, organizationId?: string | null): ConvertContext {
  return tenantContext(userId, organizationId);
}
