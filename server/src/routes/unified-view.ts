import { Hono } from 'hono';
import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { resolveWorkspace, resolveOrgMemberIds, WorkspaceError } from '../lib/tenancy.js';
import { requireSession } from '../middleware/auth.js';

const unifiedView = new Hono();

unifiedView.use('*', requireSession);

// ============================================================
// 통합 뷰 API
//
// 갭분석, 운영매뉴얼, 스캔 결과, 편집자 상태를 하나의 응답으로 통합 반환
// 프론트엔드의 탭 기반 UI에서 단일 API 호출로 모든 데이터 제공
//
// GET /api/unified-view?year=2026&type=editor-state&scanId=xxx
// GET /api/unified-view?year=2026&type=scan-data&scanId=xxx
// GET /api/unified-view?year=2026
//
// Query Params:
//   - year: 평가 연도 (기본: 현재 연도)
//   - tab: 탭 필터링 (gap-summary | gap-detail | manual | all)
//   - type: 데이터 타입 (editor-state | scan-data | default: all)
//   - scanId: 스캔 ID (type이 editor-state 또는 scan-data일 때 필요)
// ============================================================

unifiedView.get('/', async (c) => {
  const user = c.get('user');

  const year = parseInt(c.req.query('year') || String(new Date().getFullYear()));
  const tab = c.req.query('tab') || 'all';
  const type = c.req.query('type') || 'all';
  const scanId = c.req.query('scanId');

  // Handle editor state requests
  if (type === 'editor-state' && scanId) {
    // Get saved editor state for a specific scan
    const organizationIdForLookup = c.req.query('organizationId') ?? undefined;
    let editorStateWhere: Prisma.UnifiedReportEditorStateWhereInput = { userId: user.id, scanId };
    if (organizationIdForLookup) {
      try {
        const ws = await resolveWorkspace(user.id, { organizationId: organizationIdForLookup });
        const orgScan = await prisma.scanUpload.findFirst({ where: { id: scanId, organizationId: ws.organizationId }, select: { id: true } });
        if (!orgScan) {
          return c.json({ message: '조직 소속 스캔을 찾을 수 없습니다.' }, 404);
        }
        editorStateWhere = { scanId }; // 조직 스캔이면 편집자 상태는 조직 워크스페이스 공용
      } catch (error) {
        if (error instanceof WorkspaceError) {
          return c.json({ message: error.message }, 403);
        }
        throw error;
      }
    } else {
      const ownedScan = await prisma.scanUpload.findFirst({ where: { id: scanId, userId: user.id }, select: { id: true } });
      if (!ownedScan) {
        return c.json({ message: '본인 스캔을 찾을 수 없습니다.' }, 404);
      }
    }
    const editorState = await prisma.unifiedReportEditorState.findFirst({
      where: editorStateWhere,
    });

    return c.json({ editorState: editorState || null });
  }

  // Handle scan data requests
  if (type === 'scan-data' && scanId) {
    // Get scan data for preview
    const organizationIdForScan = c.req.query('organizationId') ?? undefined;
    let scanWhere: Prisma.ScanUploadWhereInput = { id: scanId, userId: user.id };
    if (organizationIdForScan) {
      try {
        const ws = await resolveWorkspace(user.id, { organizationId: organizationIdForScan });
        scanWhere = { id: scanId, organizationId: ws.organizationId };
      } catch (error) {
        if (error instanceof WorkspaceError) {
          return c.json({ message: error.message }, 403);
        }
        throw error;
      }
    }
    const scan = await prisma.scanUpload.findFirst({
      where: scanWhere,

    });

    if (!scan) {
      return c.json({ message: '스캔을 찾을 수 없습니다.' }, 404);
    }

    return c.json({ scan });
  }

  // 역할별/조직별 데이터 접근 제어
  const userRole = user.role;
  let targetUserIds: string[] = [user.id];
  let orgId: string | null = null;

  const organizationId = c.req.query('organizationId') ?? undefined;
  if (organizationId) {
    try {
      const ws = await resolveWorkspace(user.id, { organizationId });
      orgId = ws.organizationId;
      if (orgId) {
        await resolveOrgMemberIds(user.id, orgId); // 멤버십/소유자 검증
      }
    } catch (error) {
      if (error instanceof WorkspaceError) {
        return c.json({ message: error.message }, 403);
      }
      throw error;
    }
  }

  if (!orgId) {
    if (userRole === 'ADMIN') {
      targetUserIds = [];
    } else if (userRole === 'MANAGER') {
      // SessionUser 에는 company 가 없어 DB 에서 조회 (MANAGER 범위 필터에만 사용)
      const dbUser = await prisma.user.findUnique({
        where: { id: user.id },
        select: { company: true },
      });
      const userCompany = dbUser?.company;
      if (userCompany) {
        const companyUsers = await prisma.user.findMany({
          where: { company: userCompany },
          select: { id: true },
        });
        targetUserIds = companyUsers.map(u => u.id);
      }
    }
  } else {
    targetUserIds = [];
  }

  const userIdFilter = targetUserIds.length === 0 ? {} : { userId: { in: targetUserIds } };
  // 조직 모드: 조직 소유 데이터만 (멤버 개인 데이터 비노출)
  const whereFor = (model: 'gap' | 'manual' | 'scan' | 'scanResult' | 'report'): Record<string, unknown> => {
    if (!orgId) return userIdFilter;
    switch (model) {
      case 'gap':
        return { organizationId: orgId };
      case 'manual':
        return { organizationId: orgId };
      case 'scan':
        return { organizationId: orgId };
      case 'scanResult':
        return { scanUpload: { organizationId: orgId } };
      case 'report':
        return { asset: { organizationId: orgId } };
    }
  };

  // ============================================================
  // 1. 통제항목 전체 목록 (도메인/영역 포함)
  // ============================================================
  const allControls = await prisma.iSMSControl.findMany({
    orderBy: [{ domain: 'asc' }, { order: 'asc' }],
  });

  // ============================================================
  // 2. 갭분석 데이터 조회
  // ============================================================
  const gapItems = await prisma.gapAnalysis.findMany({
    where: { ...whereFor('gap'), year } as Prisma.GapAnalysisWhereInput,
    orderBy: { createdAt: 'desc' },
  });

  // 갭분석을 complianceItemId 기준으로 매핑
  const gapMap = new Map<string, typeof gapItems[0]>();
  gapItems.forEach((g) => {
    gapMap.set(g.complianceItemId, g);
  });

  // ============================================================
  // 3. 도메인별 통계 계산
  // ============================================================
  const compliant = gapItems.filter((g) => g.status === 'Y').length;
  const partial = gapItems.filter((g) => g.status === 'P').length;
  const nonCompliant = gapItems.filter((g) => g.status === 'N').length;
  const na = gapItems.filter((g) => g.status === 'NA').length;
  const notAssessed = allControls.length - gapItems.length;
  const totalItems = allControls.length;
  const validDenominator = totalItems - na > 0 ? totalItems - na : totalItems;
  const complianceRate = validDenominator > 0
    ? Math.round(((compliant * 1.0 + partial * 0.5) / validDenominator) * 100)
    : 0;

  // 도메인별 통계
  const domainMap: Record<string, {
    total: number; compliant: number; partial: number;
    nonCompliant: number; na: number; notAssessed: number;
  }> = {};

  allControls.forEach((item) => {
    if (!domainMap[item.domain]) {
      domainMap[item.domain] = { total: 0, compliant: 0, partial: 0, nonCompliant: 0, na: 0, notAssessed: 0 };
    }
    domainMap[item.domain].total += 1;
  });

  gapItems.forEach((g) => {
    const item = allControls.find((i) => i.id === g.complianceItemId);
    if (item && domainMap[item.domain]) {
      if (g.status === 'Y') domainMap[item.domain].compliant += 1;
      else if (g.status === 'P') domainMap[item.domain].partial += 1;
      else if (g.status === 'N') domainMap[item.domain].nonCompliant += 1;
      else if (g.status === 'NA') domainMap[item.domain].na += 1;
    }
  });

  Object.values(domainMap).forEach((d) => {
    d.notAssessed = d.total - (d.compliant + d.partial + d.nonCompliant + d.na);
  });

  // ============================================================
  // 4. 연도 목록
  // ============================================================
  const years = await prisma.gapAnalysis.findMany({
    where: whereFor('gap') as Prisma.GapAnalysisWhereInput,
    select: { year: true },
    distinct: ['year'],
    orderBy: { year: 'desc' },
  });

  // ============================================================
  // 5. 운영매뉴얼 조회
  // ============================================================
  const manuals = await prisma.operationManual.findMany({
    where: whereFor('manual') as Prisma.OperationManualWhereInput,
    orderBy: { updatedAt: 'desc' },
    include: {
      approver: { select: { name: true, email: true } },
      versions: {
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: { id: true, version: true, status: true, changeLog: true, createdAt: true },
      },
    },
  });

  // ============================================================
  // 6. 스캔 결과 조회
  // ============================================================
  const scanUploads = await prisma.scanUpload.findMany({
    where: whereFor('scan') as Prisma.ScanUploadWhereInput,
    select: {
      id: true, fileName: true, originalName: true, status: true, score: true,
      critical: true, high: true, medium: true, low: true, findings: true,
      assetId: true, createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
    take: 20,
  });

  const scans = scanUploads.map((u) => ({
    id: u.id,
    fileName: u.fileName,
    originalName: u.originalName,
    status: u.status,
    score: u.score,
    critical: u.critical,
    high: u.high,
    medium: u.medium,
    low: u.low,
    findings: u.findings ? JSON.parse(u.findings) : [],
    assetId: u.assetId,
    createdAt: u.createdAt.toISOString(),
  }));

  // ============================================================
  // 7. ScanResult: 스캔 결과 ↔ 통제항목 연결 데이터
  // ============================================================
  const scanResults = await prisma.scanResult.findMany({
    where: whereFor('scanResult') as Prisma.ScanResultWhereInput,
    select: {
      id: true,
      scanUploadId: true,
      complianceItemId: true,
      linkageType: true,
      relevanceScore: true,
      impactAnalysis: true,
      recommendation: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  // 통제항목별 스캔 영향 매핑 생성
  const scanImpactByControl: Record<string, {
    totalFindings: number;
    maxRelevance: number;
    linkedScans: string[];
  }> = {};

  for (const sr of scanResults) {
    if (!scanImpactByControl[sr.complianceItemId]) {
      scanImpactByControl[sr.complianceItemId] = {
        totalFindings: 0,
        maxRelevance: 0,
        linkedScans: [],
      };
    }
    const entry = scanImpactByControl[sr.complianceItemId];
    entry.totalFindings++;
    entry.maxRelevance = Math.max(entry.maxRelevance, sr.relevanceScore);
    if (!entry.linkedScans.includes(sr.scanUploadId)) {
      entry.linkedScans.push(sr.scanUploadId);
    }
  }

  // ============================================================
  // 8. 보고서 조회
  // ============================================================
  const reports = await prisma.report.findMany({
    where: whereFor('report') as Prisma.ReportWhereInput,
    select: {
      id: true, title: true, type: true, status: true, version: true, createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
    take: 10,
  });

  // ============================================================
  // 9. 통합 보고서 데이터 구성
  // ============================================================
  const unifiedData = {
    year,
    gapSummary: {
      total: totalItems,
      assessed: gapItems.length,
      compliant,
      partial,
      nonCompliant,
      na,
      notAssessed,
      complianceRate: Math.min(complianceRate, 100),
      domainStats: Object.entries(domainMap).map(([domain, stats]) => ({
        domain,
        ...stats,
        score: stats.total > 0
          ? Math.round(((stats.compliant + stats.partial * 0.5) / (stats.total - stats.na > 0 ? stats.total - stats.na : stats.total)) * 100)
          : 0,
      })),
      years: years.map((y) => y.year),
    },
    // 갭분석 상세 (탭 2: Gap 상세 결과)
    gapDetail: allControls.map((control) => ({
      id: control.id,
      code: control.code,
      domain: control.domain,
      area: control.area,
      title: control.title,
      description: control.description,
      requirement: control.requirement,
      objective: control.objective,
      keyChecks: control.keyChecks,
      order: control.order,
      gap: gapMap.get(control.id) ? {
        id: gapMap.get(control.id)!.id,
        status: gapMap.get(control.id)!.status,
        operationStatus: gapMap.get(control.id)!.operationStatus,
        certType: gapMap.get(control.id)!.certType,
        operationDetail: gapMap.get(control.id)!.operationDetail,
        relatedDocs: gapMap.get(control.id)!.relatedDocs,
        evidenceRecords: gapMap.get(control.id)!.evidenceRecords,
        evidence: gapMap.get(control.id)!.evidence,
        assessment: gapMap.get(control.id)!.assessment,
        remediation: gapMap.get(control.id)!.remediation,
        relatedEvidence: gapMap.get(control.id)!.relatedEvidence,
        interviewee: gapMap.get(control.id)!.interviewee,
        score: gapMap.get(control.id)!.score,
        managerName: gapMap.get(control.id)!.managerName,
        reviewDate: gapMap.get(control.id)!.reviewDate,
      } : null,
    })),
    // 운영매뉴얼 (탭 3: 운영명세서)
    manuals,
    // 스캔 결과
    scans,
    // 스캔 ↔ 통제항목 연결
    scanImpactByControl,
    // 보고서 목록
    reports,
  };

  // ============================================================
  // 탭별 필터링 (선택적)
  // ============================================================
  if (tab === 'gap-summary') {
    return c.json({
      year: unifiedData.year,
      gapSummary: unifiedData.gapSummary,
    });
  }

  if (tab === 'gap-detail') {
    return c.json({
      year: unifiedData.year,
      gapDetail: unifiedData.gapDetail,
    });
  }

  if (tab === 'manual') {
    return c.json({
      year: unifiedData.year,
      manuals: unifiedData.manuals,
    });
  }

  // 기본: 전체 데이터 반환
  return c.json(unifiedData);
});

// POST /api/unified-view - Save editor state
unifiedView.post('/', async (c) => {
  const user = c.get('user');

  const body = await c.req.json();
  const { scanId, editorState } = body;

  if (!scanId || !editorState) {
    return c.json(
      { message: '스캔 ID와 편집자 상태가 필요합니다.' },
      400
    );
  }

  // Verify the scan belongs to the user (조직 모드는 조직 소속 스캔 허용)
  const organizationId = typeof body?.organizationId === 'string' ? body.organizationId : undefined;
  let scanWhere: Prisma.ScanUploadWhereInput = { id: scanId, userId: user.id };
  if (organizationId) {
    try {
      const ws = await resolveWorkspace(user.id, { organizationId });
      if (ws.organizationId) scanWhere = { id: scanId, organizationId: ws.organizationId };
    } catch {
      // 조직 지정이 잘못되면 개인 범위로 폴백
    }
  }
  const scan = await prisma.scanUpload.findFirst({ where: scanWhere });

  if (!scan) {
    return c.json(
      { message: '스캔을 찾을 수 없습니다.' },
      404
    );
  }

  // Upsert editor state
  const upsertedState = await prisma.unifiedReportEditorState.upsert({
    where: {
      userId_scanId: {
        userId: user.id,
        scanId: scanId,
      },
    },
    update: {
      editorState,
      updatedAt: new Date(),
    },
    create: {
      userId: user.id,
      scanId: scanId,
      editorState,
    },
  });

  return c.json({
    message: '편집자 상태가 저장되었습니다.',
    editorState: upsertedState,
  });
});

export default unifiedView;
