'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import { useSession } from '@/lib/auth-client';
import { ISMS_CONTROL_CATALOG } from '@/data/ismsControls';
import { buildDemoState } from '@/data/demoSecurityData';
import {
  averageAssetScore,
  calculateAssetScore,
  calculateDor,
  calculateIsmsReadiness,
  countOpenBySeverity,
  createId,
  riskLevel,
} from '@/lib/security-utils';
import type {
  ApiKeyRecord,
  ApprovalKind,
  ApprovalRequest,
  ApprovalStatus,
  Asset,
  AssetInput,
  AutomationEvent,
  AutomationEventType,
  AutomationRules,
  ChecklistPatch,
  IngestScanInput,
  IsmsChecklistItem,
  IsmsStatus,
  RiskItem,
  SecuritySettings,
  SecurityState,
  Severity,
  TenantIdentity,
  VulnerabilityItem,
  VulnerabilityStatus,
} from '@/types/security';

const STORAGE_KEY = 'cert.security.workspace.v1';

export const DEFAULT_AUTOMATION_RULES: AutomationRules = {
  autoCreateRisks: true,
  requireInitialDiagnosisApproval: true,
  requireReDiagnosisApproval: true,
  autoQueueReDiagnosis: true,
};

export type WorkspaceSyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

interface StoredWorkspace {
  activeTenantId: string;
  tenants: Record<string, SecurityState>;
}

interface ProviderProps {
  children: React.ReactNode;
}

export interface SecurityMetrics {
  totalAssets: number;
  averageScore: number;
  openCriticalHigh: number;
  ismsReadiness: number;
  totalVulnerabilities: number;
  openVulnerabilities: number;
  bySeverity: Record<'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW', number>;
  categoryDistribution: Array<{ category: string; count: number }>;
  assetGrades: Array<{ asset: Asset; grade: 'A' | 'B' | 'C' | 'D' | 'E' }>;
  checklistGaps: IsmsChecklistItem[];
  risksAboveDoa: RiskItem[];
  soaRows: IsmsChecklistItem[];
  pendingApprovals: number;
  assetReadiness: Array<{
    asset: Asset;
    readiness: number;
    gaps: number;
    linkedControls: number;
  }>;
}

type SecurityAction =
  | { type: 'LOAD'; state: SecurityState }
  | { type: 'SYNC_EXTERNAL'; state: SecurityState; tenantId: string }
  | { type: 'ADD_ASSET'; tenantId: string; asset: Asset }
  | { type: 'ADD_ASSETS'; tenantId: string; assets: Asset[] }
  | { type: 'REMOVE_ASSET'; tenantId: string; assetId: string }
  | { type: 'INGEST_SCAN'; tenantId: string; organizationId: string; payload: IngestScanInput; scanId: string; detectedAt: string; requestedBy: string }
  | { type: 'UPDATE_VULNERABILITY'; tenantId: string; vulnerabilityId: string; status: VulnerabilityStatus; resolvedAt: string | null; requestedBy: string }
  | { type: 'UPDATE_CHECKLIST'; tenantId: string; itemId: string; patch: ChecklistPatch; updatedAt: string }
  | { type: 'SET_CHECKLIST_ASSETS'; tenantId: string; itemId: string; assetIds: string[]; updatedAt: string }
  | { type: 'APPEND_EVENT'; tenantId: string; event: AutomationEvent }
  | { type: 'ADD_APPROVAL'; tenantId: string; approval: ApprovalRequest; event: AutomationEvent | null }
  | { type: 'DECIDE_APPROVAL'; tenantId: string; approvalId: string; status: Extract<ApprovalStatus, 'APPROVED' | 'REJECTED'>; decidedBy: string; decidedAt: string; note: string }
  | { type: 'SET_AUTOMATION_RULES'; tenantId: string; rules: AutomationRules }
  | { type: 'SYNC_SERVER'; state: SecurityState }
  | { type: 'ADD_RISK'; tenantId: string; risk: RiskItem }
  | { type: 'UPDATE_RISK'; tenantId: string; riskId: string; patch: Partial<RiskItem>; updatedAt: string }
  | { type: 'REMOVE_RISK'; tenantId: string; riskId: string }
  | { type: 'SET_DOA'; tenantId: string; threshold: number }
  | { type: 'SET_RISK_APPETITE'; tenantId: string; value: string }
  | { type: 'REGENERATE_API_KEY'; tenantId: string; key: ApiKeyRecord }
  | { type: 'LOAD_DEMO'; state: SecurityState }
  | { type: 'RESET'; state: SecurityState };

function nowIso(): string {
  return new Date().toISOString();
}

function randomHex(bytes: number): string {
  const buffer = new Uint8Array(bytes);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(buffer);
  } else {
    for (let i = 0; i < buffer.length; i += 1) buffer[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(buffer, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function generateApiKeyValue(): string {
  return `cert_live_${randomHex(24)}`;
}

function createApiKey(tenant: TenantIdentity): ApiKeyRecord {
  return {
    id: createId('key'),
    tenantId: tenant.tenantId,
    organizationId: tenant.organizationId,
    label: '기본 API 키',
    value: generateApiKeyValue(),
    createdAt: nowIso(),
    lastUsedAt: null,
  };
}

function createChecklist(tenant: TenantIdentity): IsmsChecklistItem[] {
  const timestamp = nowIso();
  return ISMS_CONTROL_CATALOG.map((control) => ({
    id: `isms_${control.controlNo.replace(/\./g, '_')}`,
    tenantId: tenant.tenantId,
    organizationId: tenant.organizationId,
    domain: control.domain,
    controlNo: control.controlNo,
    title: control.title,
    question: control.question,
    status: 'N' as IsmsStatus,
    evidenceMemo: '',
    owner: '',
    riskScore: control.defaultRiskScore,
    actionPlan: '',
    soaJustification: '',
    assetIds: [],
    updatedAt: timestamp,
  }));
}

export function createInitialState(tenant: TenantIdentity): SecurityState {
  return {
    version: 1,
    tenant,
    assets: [],
    vulnerabilities: [],
    checklist: createChecklist(tenant),
    risks: [],
    apiKeys: [createApiKey(tenant)],
    approvals: [],
    automationEvents: [],
    settings: {
      doaThreshold: 60,
      riskAppetite: '중위험 이하 수용 (DoR 60 이하)',
      automationRules: DEFAULT_AUTOMATION_RULES,
    },
    lastUpdated: nowIso(),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function filterTenantRecords<T>(
  value: unknown,
  tenant: TenantIdentity,
  requiredKeys: string[],
): T[] {
  if (!Array.isArray(value)) return [];
  return value.filter((entry): entry is Record<string, unknown> => {
    if (!isRecord(entry)) return false;
    if (entry.tenantId !== tenant.tenantId) return false;
    if (entry.organizationId !== tenant.organizationId) return false;
    return requiredKeys.every((key) => key in entry);
  }) as unknown as T[];
}

function sanitizeStoredState(value: unknown): SecurityState | null {
  if (!isRecord(value) || value.version !== 1 || !isRecord(value.tenant)) return null;
  const tenantValue = value.tenant;
  const tenant: TenantIdentity = {
    tenantId: asString(tenantValue.tenantId),
    organizationId: asString(tenantValue.organizationId),
    organizationName: asString(tenantValue.organizationName, 'CERT 고객사'),
    plan:
      tenantValue.plan === 'PRO' || tenantValue.plan === 'ENTERPRISE' ? tenantValue.plan : 'FREE',
  };
  if (!tenant.tenantId || !tenant.organizationId) return null;

  const assets = filterTenantRecords<Asset>(value.assets, tenant, ['id', 'hostname', 'ip', 'osType', 'securityScore']);
  const vulnerabilities = filterTenantRecords<VulnerabilityItem>(value.vulnerabilities, tenant, [
    'id',
    'assetId',
    'code',
    'severity',
    'status',
  ]);
  const checklist = filterTenantRecords<IsmsChecklistItem>(value.checklist, tenant, [
    'id',
    'controlNo',
    'status',
  ]);
  const risks = filterTenantRecords<RiskItem>(value.risks, tenant, ['id', 'assetId', 'dor']);
  const apiKeys = filterTenantRecords<ApiKeyRecord>(value.apiKeys, tenant, ['id', 'value']);
  const approvals = filterTenantRecords<ApprovalRequest>(value.approvals, tenant, ['id', 'kind', 'status']);
  const automationEvents = filterTenantRecords<AutomationEvent>(value.automationEvents, tenant, [
    'id',
    'type',
    'message',
  ]);

  const settingsValue = isRecord(value.settings) ? value.settings : {};
  const rulesValue = isRecord(settingsValue.automationRules) ? settingsValue.automationRules : {};
  const automationRules: AutomationRules = {
    autoCreateRisks: rulesValue.autoCreateRisks !== false,
    requireInitialDiagnosisApproval: rulesValue.requireInitialDiagnosisApproval !== false,
    requireReDiagnosisApproval: rulesValue.requireReDiagnosisApproval !== false,
    autoQueueReDiagnosis: rulesValue.autoQueueReDiagnosis !== false,
  };
  const settings: SecuritySettings = {
    doaThreshold: asNumber(settingsValue.doaThreshold, 60),
    riskAppetite: asString(settingsValue.riskAppetite, '중위험 이하 수용 (DoR 60 이하)'),
    automationRules,
  };

  const normalizedChecklist = (checklist.length > 0 ? checklist : createChecklist(tenant)).map((item) => ({
    ...item,
    assetIds: Array.isArray(item.assetIds)
      ? item.assetIds.filter((assetId): assetId is string => typeof assetId === 'string')
      : [],
  }));

  return {
    version: 1,
    tenant,
    assets,
    vulnerabilities,
    checklist: normalizedChecklist,
    risks,
    apiKeys: apiKeys.length > 0 ? apiKeys : [createApiKey(tenant)],
    approvals,
    automationEvents,
    settings,
    lastUpdated: asString(value.lastUpdated, nowIso()),
  };
}

/** 서버에 저장된 워크스페이스 페이로드를 검증·정규화한다. */
export function parseSecurityStatePayload(value: unknown): SecurityState | null {
  return sanitizeStoredState(value);
}

function parseWorkspace(raw: string | null): StoredWorkspace | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || !isRecord(parsed.tenants)) return null;
    const tenants: Record<string, SecurityState> = {};
    for (const [tenantId, entry] of Object.entries(parsed.tenants)) {
      const state = sanitizeStoredState(entry);
      if (state && state.tenant.tenantId === tenantId) tenants[tenantId] = state;
    }
    return { activeTenantId: asString(parsed.activeTenantId), tenants };
  } catch {
    return null;
  }
}

function readWorkspace(): StoredWorkspace | null {
  if (typeof window === 'undefined') return null;
  try {
    return parseWorkspace(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

function writeWorkspace(state: SecurityState): void {
  if (typeof window === 'undefined') return;
  // 세션 로딩 전 임시 guest 상태는 저장하지 않는다.
  if (state.tenant.tenantId === 'tenant_guest') return;
  try {
    const current = readWorkspace();
    const tenants = { ...(current?.tenants ?? {}), [state.tenant.tenantId]: state };
    const payload: StoredWorkspace = { activeTenantId: state.tenant.tenantId, tenants };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // 저장 공간 부족/프라이빗 모드에서는 메모리 상태로 계속 동작한다.
  }
}

function updateAssetScore(state: SecurityState, assetId: string): SecurityState {
  const asset = state.assets.find((item) => item.id === assetId);
  if (!asset) return state;
  const vulnerabilities = state.vulnerabilities.filter((item) => item.assetId === assetId);
  const securityScore = calculateAssetScore(vulnerabilities);
  return {
    ...state,
    assets: state.assets.map((item) =>
      item.id === assetId ? { ...item, securityScore, updatedAt: nowIso() } : item,
    ),
    lastUpdated: nowIso(),
  };
}

function severityToVulnerabilityLevel(severity: Severity): number {
  return severity === 'CRITICAL' ? 5 : severity === 'HIGH' ? 4 : severity === 'MEDIUM' ? 3 : 2;
}

function makeAutomationEvent(
  state: SecurityState,
  type: AutomationEventType,
  message: string,
  assetId: string | null,
  createdAt: string,
): AutomationEvent {
  return {
    id: `evt_${type}_${createdAt}_${state.automationEvents.length}`,
    tenantId: state.tenant.tenantId,
    organizationId: state.tenant.organizationId,
    type,
    message,
    assetId,
    createdAt,
  };
}

function reducer(state: SecurityState, action: SecurityAction): SecurityState {
  if (action.type === 'SYNC_SERVER') {
    return action.state;
  }
  if (action.type === 'LOAD' || action.type === 'LOAD_DEMO' || action.type === 'RESET') {
    return action.state;
  }
  if (action.type === 'SYNC_EXTERNAL') {
    if (action.tenantId !== state.tenant.tenantId) return state;
    return action.state;
  }
  if (action.tenantId !== state.tenant.tenantId) {
    // 교차 테넌트 액션은 조용히 거부한다.
    return state;
  }

  switch (action.type) {
    case 'ADD_ASSET':
      if (state.assets.some((item) => item.id === action.asset.id)) return state;
      return { ...state, assets: [action.asset, ...state.assets], lastUpdated: nowIso() };
    case 'ADD_ASSETS': {
      const existing = new Set(state.assets.map((item) => item.id));
      const next = action.assets.filter((item) => !existing.has(item.id));
      return { ...state, assets: [...next, ...state.assets], lastUpdated: nowIso() };
    }
    case 'REMOVE_ASSET':
      return {
        ...state,
        assets: state.assets.filter((item) => item.id !== action.assetId),
        vulnerabilities: state.vulnerabilities.filter((item) => item.assetId !== action.assetId),
        risks: state.risks.filter((item) => item.assetId !== action.assetId),
        lastUpdated: nowIso(),
      };
    case 'INGEST_SCAN': {
      const asset = state.assets.find((item) => item.id === action.payload.assetId);
      if (!asset) return state;
      const existingByCode = new Map(
        state.vulnerabilities
          .filter((item) => item.assetId === asset.id)
          .map((item) => [item.code, item]),
      );
      const ingested: VulnerabilityItem[] = action.payload.results.map((result) => {
        const existing = existingByCode.get(result.code);
        if (existing) {
          return {
            ...existing,
            category: result.category,
            title: result.title,
            severity: result.severity,
            status: result.status,
            evidence: result.evidence,
            remediationCmd: result.remediation,
            detectedAt: action.detectedAt,
            resolvedAt: result.status === 'SAFE' ? action.detectedAt : null,
            scanId: action.scanId,
          };
        }
        return {
          id: `vuln_${asset.id}_${result.code}`,
          tenantId: state.tenant.tenantId,
          organizationId: state.tenant.organizationId,
          assetId: asset.id,
          code: result.code,
          category: result.category,
          title: result.title,
          severity: result.severity,
          status: result.status,
          kisaCriteria: `${result.title} 항목의 KISA 기술적 보호조치 기준을 충족해야 합니다.`,
          evidence: result.evidence,
          remediationCmd: result.remediation,
          impact: `${result.category} 영역의 보안 설정 미흡으로 침해 위험이 증가합니다.`,
          detectedAt: action.detectedAt,
          resolvedAt: result.status === 'SAFE' ? action.detectedAt : null,
          scanId: action.scanId,
        };
      });
      const codes = new Set(ingested.map((item) => item.code));
      const untouched = state.vulnerabilities.filter(
        (item) => item.assetId !== asset.id || !codes.has(item.code),
      );
      const nextState: SecurityState = {
        ...state,
        assets: state.assets.map((item) =>
          item.id === asset.id
            ? {
                ...item,
                osVersion: action.payload.meta.os || item.osVersion,
                lastScanAt: action.detectedAt,
                updatedAt: action.detectedAt,
              }
            : item,
        ),
        vulnerabilities: [...ingested, ...untouched],
        lastUpdated: nowIso(),
      };

      const scored = updateAssetScore(nextState, asset.id);
      const events: AutomationEvent[] = [];
      let risks = scored.risks;
      let approvals = scored.approvals;

      if (scored.settings.automationRules.autoCreateRisks) {
        const autoRisks: RiskItem[] = [];
        for (const vuln of ingested) {
          if (vuln.status !== 'VULNERABLE') continue;
          if (vuln.severity !== 'CRITICAL' && vuln.severity !== 'HIGH') continue;
          const riskId = `risk_auto_${asset.id}_${vuln.code}`;
          if (risks.some((risk) => risk.id === riskId)) continue;
          const vulnerabilityLevel = severityToVulnerabilityLevel(vuln.severity);
          const dor = calculateDor(4, 4, vulnerabilityLevel);
          autoRisks.push({
            id: riskId,
            tenantId: scored.tenant.tenantId,
            organizationId: scored.tenant.organizationId,
            assetId: asset.id,
            title: `[자동] ${vuln.code} ${vuln.title}`,
            assetValue: 4,
            threatLikelihood: 4,
            vulnerabilityLevel,
            dor,
            doaExceeded: dor > scored.settings.doaThreshold,
            treatmentPlan: '진단 결과 기반 자동 생성 · 조치 계획 수립 필요',
            owner: '',
            status: 'IDENTIFIED',
            createdAt: action.detectedAt,
            updatedAt: action.detectedAt,
          });
        }
        if (autoRisks.length > 0) {
          risks = [...autoRisks, ...risks];
          events.push(
            makeAutomationEvent(
              scored,
              'RISK_AUTO_CREATED',
              `${asset.hostname}: 취약점 ${autoRisks.length}건에서 위험 항목을 자동 생성했습니다.`,
              asset.id,
              action.detectedAt,
            ),
          );
        }
      }

      const reportApprovalId = `approval_report_${action.scanId}`;
      if (!approvals.some((approval) => approval.id === reportApprovalId)) {
        const approval: ApprovalRequest = {
          id: reportApprovalId,
          tenantId: scored.tenant.tenantId,
          organizationId: scored.tenant.organizationId,
          kind: 'REPORT_PUBLISH',
          title: `${asset.hostname} 진단 결과 보고서 발행 승인`,
          description: `진단 결과 ${ingested.length}건(취약 ${ingested.filter((item) => item.status === 'VULNERABLE').length}건)에 대한 보고서 발행 승인 요청입니다.`,
          assetId: asset.id,
          scanId: action.scanId,
          status: 'PENDING',
          requestedBy: action.requestedBy,
          requestedAt: action.detectedAt,
          decidedBy: null,
          decidedAt: null,
          decisionNote: '',
        };
        approvals = [approval, ...approvals];
        events.push(
          makeAutomationEvent(
            scored,
            'REPORT_APPROVAL_REQUESTED',
            `${asset.hostname} 보고서 발행 승인을 요청했습니다.`,
            asset.id,
            action.detectedAt,
          ),
        );
      }

      return {
        ...scored,
        risks,
        approvals,
        automationEvents: [...events, ...scored.automationEvents].slice(0, 200),
        lastUpdated: nowIso(),
      };
    }
    case 'UPDATE_VULNERABILITY': {
      const target = state.vulnerabilities.find((item) => item.id === action.vulnerabilityId);
      if (!target) return state;
      const nextState: SecurityState = {
        ...state,
        vulnerabilities: state.vulnerabilities.map((item) =>
          item.id === action.vulnerabilityId
            ? { ...item, status: action.status, resolvedAt: action.resolvedAt }
            : item,
        ),
        lastUpdated: nowIso(),
      };
      const scored = updateAssetScore(nextState, target.assetId);
      if (action.status !== 'SAFE') return scored;

      const decidedAt = action.resolvedAt ?? nowIso();
      const asset = scored.assets.find((item) => item.id === target.assetId);
      const events: AutomationEvent[] = [
        makeAutomationEvent(
          scored,
          'REMEDIATION_COMPLETED',
          `${asset?.hostname ?? '자산'} · ${target.code} 조치 완료 처리`,
          target.assetId,
          decidedAt,
        ),
      ];
      let approvals = scored.approvals;
      if (
        scored.settings.automationRules.requireReDiagnosisApproval &&
        !approvals.some(
          (approval) =>
            approval.kind === 'RE_DIAGNOSIS' &&
            approval.assetId === target.assetId &&
            approval.status === 'PENDING',
        )
      ) {
        const approval: ApprovalRequest = {
          id: `approval_rediag_${target.assetId}_${target.id}`,
          tenantId: scored.tenant.tenantId,
          organizationId: scored.tenant.organizationId,
          kind: 'RE_DIAGNOSIS',
          title: `${asset?.hostname ?? '자산'} 이행 점검(재진단) 승인`,
          description: `${target.code} ${target.title} 조치 완료에 따른 재진단 승인 요청입니다.`,
          assetId: target.assetId,
          scanId: target.scanId,
          status: 'PENDING',
          requestedBy: action.requestedBy,
          requestedAt: decidedAt,
          decidedBy: null,
          decidedAt: null,
          decisionNote: '',
        };
        approvals = [approval, ...approvals];
        events.push(
          makeAutomationEvent(
            scored,
            'RE_DIAGNOSIS_REQUESTED',
            `${asset?.hostname ?? '자산'} 재진단 승인을 요청했습니다.`,
            target.assetId,
            decidedAt,
          ),
        );
      }
      return {
        ...scored,
        approvals,
        automationEvents: [...events, ...scored.automationEvents].slice(0, 200),
      };
    }
    case 'UPDATE_CHECKLIST':
      return {
        ...state,
        checklist: state.checklist.map((item) =>
          item.id === action.itemId ? { ...item, ...action.patch, updatedAt: action.updatedAt } : item,
        ),
        lastUpdated: nowIso(),
      };
    case 'SET_CHECKLIST_ASSETS':
      return {
        ...state,
        checklist: state.checklist.map((item) =>
          item.id === action.itemId ? { ...item, assetIds: action.assetIds, updatedAt: action.updatedAt } : item,
        ),
        lastUpdated: nowIso(),
      };
    case 'APPEND_EVENT':
      return {
        ...state,
        automationEvents: [action.event, ...state.automationEvents].slice(0, 200),
        lastUpdated: nowIso(),
      };
    case 'ADD_APPROVAL':
      if (state.approvals.some((approval) => approval.id === action.approval.id)) return state;
      return {
        ...state,
        approvals: [action.approval, ...state.approvals],
        automationEvents: action.event
          ? [action.event, ...state.automationEvents].slice(0, 200)
          : state.automationEvents,
        lastUpdated: nowIso(),
      };
    case 'DECIDE_APPROVAL': {
      const target = state.approvals.find((approval) => approval.id === action.approvalId);
      if (!target) return state;
      const queued =
        action.status === 'APPROVED' &&
        target.kind === 'RE_DIAGNOSIS' &&
        state.settings.automationRules.autoQueueReDiagnosis;
      const event = makeAutomationEvent(
        state,
        action.status === 'APPROVED' ? 'APPROVAL_APPROVED' : 'APPROVAL_REJECTED',
        `${target.title} ${action.status === 'APPROVED' ? '승인' : '반려'}${queued ? ' · 재진단 대기열 등록' : ''}`,
        target.assetId,
        action.decidedAt,
      );
      return {
        ...state,
        approvals: state.approvals.map((approval) =>
          approval.id === action.approvalId
            ? {
                ...approval,
                status: action.status,
                decidedBy: action.decidedBy,
                decidedAt: action.decidedAt,
                decisionNote: action.note,
              }
            : approval,
        ),
        automationEvents: [event, ...state.automationEvents].slice(0, 200),
        lastUpdated: nowIso(),
      };
    }
    case 'SET_AUTOMATION_RULES': {
      const event = makeAutomationEvent(
        state,
        'RULES_UPDATED',
        `자동화 규칙 변경 · 위험 자동생성 ${action.rules.autoCreateRisks ? 'ON' : 'OFF'} · 재진단 승인 ${action.rules.requireReDiagnosisApproval ? 'ON' : 'OFF'}`,
        null,
        nowIso(),
      );
      return {
        ...state,
        settings: { ...state.settings, automationRules: action.rules },
        automationEvents: [event, ...state.automationEvents].slice(0, 200),
        lastUpdated: nowIso(),
      };
    }
    case 'ADD_RISK':
      if (state.risks.some((item) => item.id === action.risk.id)) return state;
      return { ...state, risks: [action.risk, ...state.risks], lastUpdated: nowIso() };
    case 'UPDATE_RISK':
      return {
        ...state,
        risks: state.risks.map((item) =>
          item.id === action.riskId ? { ...item, ...action.patch, updatedAt: action.updatedAt } : item,
        ),
        lastUpdated: nowIso(),
      };
    case 'REMOVE_RISK':
      return { ...state, risks: state.risks.filter((item) => item.id !== action.riskId), lastUpdated: nowIso() };
    case 'SET_DOA':
      return {
        ...state,
        settings: { ...state.settings, doaThreshold: action.threshold },
        risks: state.risks.map((risk) => ({ ...risk, doaExceeded: risk.dor > action.threshold })),
        lastUpdated: nowIso(),
      };
    case 'SET_RISK_APPETITE':
      return {
        ...state,
        settings: { ...state.settings, riskAppetite: action.value },
        lastUpdated: nowIso(),
      };
    case 'REGENERATE_API_KEY':
      return { ...state, apiKeys: [action.key, ...state.apiKeys], lastUpdated: nowIso() };
    default:
      return state;
  }
}

function gradeForScore(score: number): 'A' | 'B' | 'C' | 'D' | 'E' {
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  if (score >= 50) return 'D';
  return 'E';
}

export function selectMetrics(state: SecurityState): SecurityMetrics {
  const bySeverity = countOpenBySeverity(state.vulnerabilities);
  const categoryMap = new Map<string, number>();
  for (const item of state.vulnerabilities) {
    if (item.status !== 'VULNERABLE') continue;
    categoryMap.set(item.category, (categoryMap.get(item.category) ?? 0) + 1);
  }
  const checklistGaps = state.checklist.filter((item) => item.status === 'N' || item.status === 'P');
  const soaRows = state.checklist.filter((item) => item.status !== 'NA');
  return {
    totalAssets: state.assets.length,
    averageScore: averageAssetScore(state.assets),
    openCriticalHigh: bySeverity.CRITICAL + bySeverity.HIGH,
    ismsReadiness: calculateIsmsReadiness(state.checklist),
    totalVulnerabilities: state.vulnerabilities.length,
    openVulnerabilities: state.vulnerabilities.filter((item) => item.status === 'VULNERABLE').length,
    bySeverity,
    categoryDistribution: Array.from(categoryMap.entries())
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count),
    assetGrades: state.assets.map((asset) => ({ asset, grade: gradeForScore(asset.securityScore) })),
    checklistGaps,
    risksAboveDoa: state.risks.filter((risk) => risk.dor > state.settings.doaThreshold),
    soaRows,
    pendingApprovals: state.approvals.filter((approval) => approval.status === 'PENDING').length,
    assetReadiness: state.assets.map((asset) => {
      const scoped = state.checklist.filter(
        (item) => item.assetIds.length === 0 || item.assetIds.includes(asset.id),
      );
      return {
        asset,
        readiness: calculateIsmsReadiness(scoped),
        gaps: scoped.filter((item) => item.status === 'N' || item.status === 'P').length,
        linkedControls: scoped.filter((item) => item.assetIds.includes(asset.id)).length,
      };
    }),
  };
}

export interface SecurityStoreValue {
  state: SecurityState;
  metrics: SecurityMetrics;
  syncStatus: WorkspaceSyncStatus;
  actions: {
    addAsset: (input: AssetInput) => Asset;
    addAssets: (inputs: AssetInput[]) => Asset[];
    removeAsset: (assetId: string) => void;
    ingestScan: (assetId: string, payload: Omit<IngestScanInput, 'assetId'>) => void;
    setVulnerabilityStatus: (vulnerabilityId: string, status: VulnerabilityStatus) => void;
    updateChecklist: (itemId: string, patch: ChecklistPatch) => void;
    setChecklistAssets: (itemId: string, assetIds: string[]) => void;
    requestApproval: (input: {
      kind: ApprovalKind;
      title: string;
      description: string;
      assetId?: string | null;
      scanId?: string | null;
    }) => void;
    decideApproval: (approvalId: string, status: Extract<ApprovalStatus, 'APPROVED' | 'REJECTED'>, note: string) => void;
    setAutomationRules: (patch: Partial<AutomationRules>) => void;
    addRisk: (input: {
      assetId: string;
      title: string;
      assetValue: number;
      threatLikelihood: number;
      vulnerabilityLevel: number;
      treatmentPlan: string;
      owner: string;
    }) => void;
    updateRisk: (riskId: string, patch: Partial<RiskItem>) => void;
    removeRisk: (riskId: string) => void;
    setDoaThreshold: (threshold: number) => void;
    setRiskAppetite: (value: string) => void;
    regenerateApiKey: () => void;
    loadDemoData: () => void;
    resetWorkspace: () => void;
  };
}

const SecurityContext = createContext<SecurityStoreValue | null>(null);

export function SecurityProvider({ children }: ProviderProps) {
  const { data: session } = useSession();
  const user = session?.user;

  const tenant = useMemo<TenantIdentity>(
    () => ({
      tenantId: user?.id ? `tenant_${user.id}` : 'tenant_guest',
      organizationId: user?.id ? `org_${user.id}` : 'org_guest',
      organizationName: user?.company || user?.name || 'CERT 고객사',
      plan: user?.plan ?? 'FREE',
    }),
    [user?.id, user?.company, user?.name, user?.plan],
  );

  const [state, dispatch] = useReducer(reducer, tenant, createInitialState);
  const [hydratedTenantId, setHydratedTenantId] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<WorkspaceSyncStatus>('idle');
  const [serverPulled, setServerPulled] = useState(false);
  const stateRef = useRef(state);
  const lastPushedRef = useRef<string | null>(null);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    const stored = readWorkspace();
    const storedState = stored?.tenants[tenant.tenantId];
    dispatch({ type: 'LOAD', state: storedState ?? createInitialState(tenant) });
    setHydratedTenantId(tenant.tenantId);
  }, [tenant]);

  useEffect(() => {
    if (hydratedTenantId !== state.tenant.tenantId) return;
    writeWorkspace(state);
  }, [state, hydratedTenantId]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      const parsed = parseWorkspace(event.newValue);
      const next = parsed?.tenants[tenant.tenantId];
      if (next) {
        dispatch({ type: 'SYNC_EXTERNAL', state: next, tenantId: tenant.tenantId });
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [tenant.tenantId]);

  // 서버 워크스페이스 최초 동기화: 서버가 더 최신이면 로드한다.
  useEffect(() => {
    if (hydratedTenantId !== tenant.tenantId || tenant.tenantId === 'tenant_guest') return;
    let cancelled = false;
    setServerPulled(false);

    const pull = async () => {
      setSyncStatus('syncing');
      try {
        const response = await fetch('/api/security-workspace', { credentials: 'include' });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data: unknown = await response.json();
        const payload = isRecord(data) ? data.payload : null;
        const serverState = payload ? parseSecurityStatePayload(payload) : null;
        if (cancelled) return;
        if (
          serverState &&
          serverState.tenant.tenantId === tenant.tenantId &&
          serverState.lastUpdated > stateRef.current.lastUpdated
        ) {
          lastPushedRef.current = serverState.lastUpdated;
          dispatch({ type: 'LOAD', state: serverState });
        }
        if (!cancelled) {
          setServerPulled(true);
          setSyncStatus('synced');
        }
      } catch {
        if (!cancelled) setSyncStatus('error');
      }
    };

    void pull();
    return () => {
      cancelled = true;
    };
  }, [hydratedTenantId, tenant.tenantId]);

  // 로컬 변경을 서버에 디바운스 저장한다.
  useEffect(() => {
    if (!serverPulled) return;
    if (hydratedTenantId !== state.tenant.tenantId || state.tenant.tenantId === 'tenant_guest') return;
    if (lastPushedRef.current === state.lastUpdated) return;
    const snapshot = state;

    const timer = window.setTimeout(async () => {
      setSyncStatus('syncing');
      try {
        const response = await fetch('/api/security-workspace', {
          method: 'PUT',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ payload: snapshot, clientUpdatedAt: snapshot.lastUpdated }),
        });
        const data: unknown = await response.json().catch(() => null);
        if (response.status === 409) {
          const payload = isRecord(data) ? data.payload : null;
          const serverState = payload ? parseSecurityStatePayload(payload) : null;
          if (serverState) {
            lastPushedRef.current = serverState.lastUpdated;
            dispatch({ type: 'LOAD', state: serverState });
            setSyncStatus('synced');
            return;
          }
        }
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        lastPushedRef.current = snapshot.lastUpdated;
        setSyncStatus('synced');
      } catch {
        setSyncStatus('error');
      }
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [hydratedTenantId, serverPulled, state]);

  const makeAsset = useCallback(
    (input: AssetInput): Asset => {
      const timestamp = nowIso();
      return {
        id: createId('asset'),
        tenantId: tenant.tenantId,
        organizationId: tenant.organizationId,
        hostname: input.hostname.trim(),
        ip: input.ip.trim(),
        osType: input.osType,
        osVersion: input.osVersion?.trim() ?? '',
        environment: input.environment,
        tags: input.tags,
        securityScore: 100,
        lastScanAt: null,
        status: 'ACTIVE',
        createdAt: timestamp,
        updatedAt: timestamp,
      };
    },
    [tenant.organizationId, tenant.tenantId],
  );

  const actor = user?.email || user?.name || 'system';

  const actions = useMemo<SecurityStoreValue['actions']>(
    () => ({
      addAsset: (input) => {
        const asset = makeAsset(input);
        dispatch({ type: 'ADD_ASSET', tenantId: tenant.tenantId, asset });
        if (state.settings.automationRules.requireInitialDiagnosisApproval) {
          const at = nowIso();
          dispatch({
            type: 'ADD_APPROVAL',
            tenantId: tenant.tenantId,
            approval: {
              id: `approval_initial_${asset.id}`,
              tenantId: tenant.tenantId,
              organizationId: tenant.organizationId,
              kind: 'INITIAL_DIAGNOSIS',
              title: `${asset.hostname} 초기 진단 실행 승인`,
              description: '자산 등록 후 진단 스크립트 실행 전 승인이 필요합니다.',
              assetId: asset.id,
              scanId: null,
              status: 'PENDING',
              requestedBy: actor,
              requestedAt: at,
              decidedBy: null,
              decidedAt: null,
              decisionNote: '',
            },
            event: makeAutomationEvent(
              state,
              'INITIAL_DIAGNOSIS_REQUESTED',
              `${asset.hostname} 초기 진단 승인을 요청했습니다.`,
              asset.id,
              at,
            ),
          });
        }
        return asset;
      },
      addAssets: (inputs) => {
        const assets = inputs.map(makeAsset);
        dispatch({ type: 'ADD_ASSETS', tenantId: tenant.tenantId, assets });
        if (state.settings.automationRules.requireInitialDiagnosisApproval) {
          for (const asset of assets) {
            const at = nowIso();
            dispatch({
              type: 'ADD_APPROVAL',
              tenantId: tenant.tenantId,
              approval: {
                id: `approval_initial_${asset.id}`,
                tenantId: tenant.tenantId,
                organizationId: tenant.organizationId,
                kind: 'INITIAL_DIAGNOSIS',
                title: `${asset.hostname} 초기 진단 실행 승인`,
                description: '자산 등록 후 진단 스크립트 실행 전 승인이 필요합니다.',
                assetId: asset.id,
                scanId: null,
                status: 'PENDING',
                requestedBy: actor,
                requestedAt: at,
                decidedBy: null,
                decidedAt: null,
                decisionNote: '',
              },
              event: null,
            });
          }
        }
        return assets;
      },
      removeAsset: (assetId) => dispatch({ type: 'REMOVE_ASSET', tenantId: tenant.tenantId, assetId }),
      ingestScan: (assetId, payload) =>
        dispatch({
          type: 'INGEST_SCAN',
          tenantId: tenant.tenantId,
          organizationId: tenant.organizationId,
          payload: { ...payload, assetId },
          scanId: createId('scan'),
          detectedAt: nowIso(),
          requestedBy: actor,
        }),
      setVulnerabilityStatus: (vulnerabilityId, status) =>
        dispatch({
          type: 'UPDATE_VULNERABILITY',
          tenantId: tenant.tenantId,
          vulnerabilityId,
          status,
          resolvedAt: status === 'SAFE' ? nowIso() : null,
          requestedBy: actor,
        }),
      updateChecklist: (itemId, patch) =>
        dispatch({
          type: 'UPDATE_CHECKLIST',
          tenantId: tenant.tenantId,
          itemId,
          patch,
          updatedAt: nowIso(),
        }),
      setChecklistAssets: (itemId, assetIds) =>
        dispatch({
          type: 'SET_CHECKLIST_ASSETS',
          tenantId: tenant.tenantId,
          itemId,
          assetIds,
          updatedAt: nowIso(),
        }),
      requestApproval: (input) => {
        const at = nowIso();
        dispatch({
          type: 'ADD_APPROVAL',
          tenantId: tenant.tenantId,
          approval: {
            id: createId('approval'),
            tenantId: tenant.tenantId,
            organizationId: tenant.organizationId,
            kind: input.kind,
            title: input.title,
            description: input.description,
            assetId: input.assetId ?? null,
            scanId: input.scanId ?? null,
            status: 'PENDING',
            requestedBy: actor,
            requestedAt: at,
            decidedBy: null,
            decidedAt: null,
            decisionNote: '',
          },
          event: makeAutomationEvent(
            state,
            'APPROVAL_REQUESTED',
            `${input.title} 승인을 요청했습니다.`,
            input.assetId ?? null,
            at,
          ),
        });
      },
      decideApproval: (approvalId, status, note) =>
        dispatch({
          type: 'DECIDE_APPROVAL',
          tenantId: tenant.tenantId,
          approvalId,
          status,
          decidedBy: actor,
          decidedAt: nowIso(),
          note,
        }),
      setAutomationRules: (patch) =>
        dispatch({
          type: 'SET_AUTOMATION_RULES',
          tenantId: tenant.tenantId,
          rules: { ...state.settings.automationRules, ...patch },
        }),
      addRisk: (input) => {
        const dor = calculateDor(input.assetValue, input.threatLikelihood, input.vulnerabilityLevel);
        const timestamp = nowIso();
        dispatch({
          type: 'ADD_RISK',
          tenantId: tenant.tenantId,
          risk: {
            id: createId('risk'),
            tenantId: tenant.tenantId,
            organizationId: tenant.organizationId,
            assetId: input.assetId,
            title: input.title,
            assetValue: input.assetValue,
            threatLikelihood: input.threatLikelihood,
            vulnerabilityLevel: input.vulnerabilityLevel,
            dor,
            doaExceeded: dor > state.settings.doaThreshold,
            treatmentPlan: input.treatmentPlan,
            owner: input.owner,
            status: 'IDENTIFIED',
            createdAt: timestamp,
            updatedAt: timestamp,
          },
        });
      },
      updateRisk: (riskId, patch) =>
        dispatch({ type: 'UPDATE_RISK', tenantId: tenant.tenantId, riskId, patch, updatedAt: nowIso() }),
      removeRisk: (riskId) => dispatch({ type: 'REMOVE_RISK', tenantId: tenant.tenantId, riskId }),
      setDoaThreshold: (threshold) => dispatch({ type: 'SET_DOA', tenantId: tenant.tenantId, threshold }),
      setRiskAppetite: (value) => dispatch({ type: 'SET_RISK_APPETITE', tenantId: tenant.tenantId, value }),
      regenerateApiKey: () =>
        dispatch({ type: 'REGENERATE_API_KEY', tenantId: tenant.tenantId, key: createApiKey(tenant) }),
      loadDemoData: () => {
        if (state.assets.length > 0) return; // 실데이터가 있으면 데모로 덮어쓰지 않는다
        const demo = buildDemoState(tenant);
        dispatch({
          type: 'LOAD_DEMO',
          state: {
            ...createInitialState(tenant),
            ...demo,
            apiKeys: state.apiKeys,
            settings: state.settings,
            lastUpdated: nowIso(),
          },
        });
      },
      resetWorkspace: () => {
        const fresh = createInitialState(tenant);
        dispatch({
          type: 'RESET',
          state: { ...fresh, apiKeys: state.apiKeys, settings: state.settings },
        });
      },
    }),
    [actor, makeAsset, state, tenant],
  );

  const metrics = useMemo(() => selectMetrics(state), [state]);

  const value = useMemo<SecurityStoreValue>(
    () => ({ state, metrics, actions, syncStatus }),
    [state, metrics, actions, syncStatus],
  );

  return <SecurityContext.Provider value={value}>{children}</SecurityContext.Provider>;
}

export function useSecurityStore(): SecurityStoreValue {
  const context = useContext(SecurityContext);
  if (!context) throw new Error('useSecurityStore must be used within <SecurityProvider>');
  return context;
}

export function useTenantAssets(): Asset[] {
  const { state } = useSecurityStore();
  return state.assets.filter(
    (asset) =>
      asset.tenantId === state.tenant.tenantId &&
      asset.organizationId === state.tenant.organizationId,
  );
}

export function useAssetVulnerabilities(assetId: string | null): VulnerabilityItem[] {
  const { state } = useSecurityStore();
  if (!assetId) return [];
  return state.vulnerabilities.filter(
    (item) => item.assetId === assetId && item.tenantId === state.tenant.tenantId,
  );
}

export function useRiskLevel(dor: number): ReturnType<typeof riskLevel> {
  return riskLevel(dor);
}
