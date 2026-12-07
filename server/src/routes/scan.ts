import { Hono } from 'hono';
import type { Prisma } from '@prisma/client';
import { createHash } from 'crypto';
import { prisma } from '../lib/prisma';
import { resolveWorkspace, WorkspaceError, canWrite } from '../lib/tenancy';
import { requireSession } from '../middleware/auth';
import { checkDiagnosticLimit } from '../lib/plan-guard';
import { basicAnalyze, analyzeChecklistResults } from '../lib/ai';
import { sanitizeObject, sanitizeText } from '../lib/sanitize';
import { grcScanUploadSuccessesTotal } from '../lib/metrics';

const scan = new Hono();

scan.use('*', requireSession);

/**
 * GET /api/scan/summary
 * 사용자의 전체 진단 결과 집계 요약.
 * - totals: 전체 진단 수, 자산 수, 평균 점수, 최근 점수, 최근 진단 시각
 * - severity: 자산별 최신 진단 기준 취약점 합계 (중복 스캔 이중집계 방지)
 * - trend: 최근 6개월 월별 진단 수·평균 점수
 * - worstAssets: 점수가 낮은 순 자산 Top 5
 */
scan.get('/summary', async (c) => {
  const user = c.get('user');

  const organizationId = c.req.query('organizationId') ?? undefined;
  let dataWhere: Prisma.ScanUploadWhereInput = { userId: user.id };
  let assetWhere: Prisma.AssetWhereInput = { userId: user.id };
  if (organizationId) {
    try {
      const ws = await resolveWorkspace(user.id, { organizationId });
      if (ws.organizationId) {
        dataWhere = { organizationId: ws.organizationId };
        assetWhere = { organizationId: ws.organizationId };
      }
    } catch (error) {
      if (error instanceof WorkspaceError) {
        return c.json({ message: error.message }, 403);
      }
      throw error;
    }
  }

  const uploads = await prisma.scanUpload.findMany({
    where: dataWhere,
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      score: true,
      critical: true,
      high: true,
      medium: true,
      low: true,
      createdAt: true,
      assetId: true,
    },
  });

  const assets = await prisma.asset.findMany({
    where: assetWhere,
    select: { id: true, name: true, type: true, address: true },
  });
  const assetNameById = new Map(assets.map(a => [a.id, a.name]));

  if (uploads.length === 0) {
    return c.json({
      totals: { scans: 0, assets: assets.length, avgScore: null, latestScore: null, latestScanAt: null },
      severity: { critical: 0, high: 0, medium: 0, low: 0 },
      trend: [],
      worstAssets: [],
    });
  }

  // 최신 진단 기준 심각도 합산 — 자산별(및 미연결 업로드별) 최신 1건만 사용
  const seenUploadKeys = new Set<string>();
  const latestPerKey = new Map<string, typeof uploads[number]>();
  for (const upload of uploads) {
    const key = upload.assetId ?? `unassigned:${upload.id}`;
    if (!seenUploadKeys.has(key)) {
      seenUploadKeys.add(key);
      latestPerKey.set(key, upload);
    }
  }
  const latestUploads = Array.from(latestPerKey.values());
  const severity = latestUploads.reduce(
    (acc, u) => ({
      critical: acc.critical + u.critical,
      high: acc.high + u.high,
      medium: acc.medium + u.medium,
      low: acc.low + u.low,
    }),
    { critical: 0, high: 0, medium: 0, low: 0 }
  );

  const avgScore = Math.round(uploads.reduce((sum, u) => sum + u.score, 0) / uploads.length);

  // 월별 추이 (최근 6개월)
  const now = new Date();
  const trend: Array<{ month: string; scans: number; avgScore: number }> = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const monthUploads = uploads.filter(u => {
      const ud = new Date(u.createdAt);
      return ud.getFullYear() === d.getFullYear() && ud.getMonth() === d.getMonth();
    });
    trend.push({
      month: monthKey,
      scans: monthUploads.length,
      avgScore: monthUploads.length
        ? Math.round(monthUploads.reduce((s, u) => s + u.score, 0) / monthUploads.length)
        : 0,
    });
  }

  // 위험 자산 Top 5 (자산별 최신 점수 기준 오름차순)
  const worstAssets = Array.from(latestPerKey.entries())
    .filter(([key]) => !key.startsWith('unassigned:'))
    .map(([key, u]) => ({
      assetId: key,
      name: assetNameById.get(key) ?? '알 수 없는 자산',
      score: u.score,
      critical: u.critical,
      high: u.high,
      scannedAt: u.createdAt,
    }))
    .sort((a, b) => a.score - b.score)
    .slice(0, 5);

  return c.json({
    totals: {
      scans: uploads.length,
      assets: assets.length,
      avgScore,
      latestScore: uploads[0].score,
      latestScanAt: uploads[0].createdAt,
    },
    severity,
    trend,
    worstAssets,
  });
});

/**
 * GET /api/scan
 * 진단 이력 목록 (페이지네이션) + 자산별 그룹/개선율.
 */
scan.get('/', async (c) => {
  const user = c.get('user');

  const query = c.req.query();
  const page = Math.max(1, parseInt(query.page || '1'));
  const pageSize = Math.min(100, Math.max(1, parseInt(query.pageSize || '50')));
  const skip = (page - 1) * pageSize;

  const organizationId = query.organizationId ?? undefined;
  let listWhere: Prisma.ScanUploadWhereInput = { userId: user.id };
  if (organizationId) {
    try {
      const ws = await resolveWorkspace(user.id, { organizationId });
      listWhere = ws.organizationId ? { organizationId: ws.organizationId } : listWhere;
    } catch (error) {
      if (error instanceof WorkspaceError) {
        return c.json({ message: error.message }, 403);
      }
      throw error;
    }
  }

  const [uploads, totalCount] = await Promise.all([
    prisma.scanUpload.findMany({
      where: listWhere,
      select: {
        id: true, fileName: true, originalName: true, status: true, score: true,
        critical: true, high: true, medium: true, low: true, findings: true,
        assetId: true, createdAt: true, fileHash: true,
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: pageSize,
    }),
    prisma.scanUpload.count({ where: listWhere }),
  ]);

  const scans = uploads.map((u) => ({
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
    fileHash: u.fileHash,
  }));

  // 자산별로 그룹화
  const assetGroups: Record<string, {
    assetId: string | null;
    assetName: string;
    scans: typeof scans;
    totalScans: number;
    firstScan: typeof scans[0] | null;
    latestScan: typeof scans[0] | null;
    improvement: { score: number; critical: number; high: number } | null;
  }> = {};

  for (const scan of scans) {
    const key = scan.assetId || `no-asset-${scan.id}`;
    const assetName = scan.originalName || '알 수 없는 자산';

    if (!assetGroups[key]) {
      assetGroups[key] = {
        assetId: scan.assetId,
        assetName,
        scans: [],
        totalScans: 0,
        firstScan: null,
        latestScan: null,
        improvement: null,
      };
    }

    assetGroups[key].scans.push(scan);
    assetGroups[key].totalScans++;
  }

  // 각 그룹에서 최초/최신 진단 및 개선율 계산
  for (const key of Object.keys(assetGroups)) {
    const group = assetGroups[key];
    // 시간순 정렬 (오래된 순)
    group.scans.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    group.firstScan = group.scans[0];
    group.latestScan = group.scans[group.scans.length - 1];

    // 개선율 계산 (최초 vs 최신)
    if (group.scans.length >= 2) {
      const first = group.firstScan!;
      const latest = group.latestScan!;
      group.improvement = {
        score: (latest.score || 0) - (first.score || 0),
        critical: (first.critical || 0) - (latest.critical || 0),
        high: (first.high || 0) - (latest.high || 0),
      };
    }
  }

  return c.json({
    scans,
    assetGroups: Object.values(assetGroups),
    pagination: { page, pageSize, totalCount, totalPages: Math.ceil(totalCount / pageSize) },
  });
});

/**
 * POST /api/scan
 * 진단 결과 파일 업로드 → 분석 → ScanUpload/ScanResult/Report/Vulnerability 원자적 저장.
 */
scan.post('/', async (c) => {
  const user = c.get('user');

  const limitCheck = await checkDiagnosticLimit(user.id);
  if (!limitCheck.allowed) {
    return c.json({
      message: limitCheck.reason || '이용 가능한 진단 횟수를 초과했습니다.',
      code: limitCheck.code || 'SCAN_LIMIT_REACHED',
      used: limitCheck.used,
      max: limitCheck.max,
      upgrade: true,
    }, 403);
  }

  const formData = await c.req.formData();
  const file = formData.get('file') as File;
  const assetId = formData.get('assetId') as string | null;
  const rawOrgId = formData.get('organizationId');
  const organizationIdParam = typeof rawOrgId === 'string' && rawOrgId.trim() ? rawOrgId.trim() : undefined;
  if (!file) {
    return c.json({ message: '파일이 없습니다.' }, 400);
  }

  // 조직 소유 진단으로 등록하려면 멤버십 + 쓰기 권한 필요
  let organizationId: string | null = null;
  if (organizationIdParam) {
    try {
      const ws = await resolveWorkspace(user.id, { organizationId: organizationIdParam });
      if (!canWrite(ws)) {
        return c.json({ message: '조직 진단을 등록할 권한이 없습니다.' }, 403);
      }
      organizationId = ws.organizationId;
    } catch (error) {
      if (error instanceof WorkspaceError) {
        return c.json({ message: error.message }, 403);
      }
      throw error;
    }
  }

  if (!file.name.endsWith('.json') && !file.name.endsWith('.txt')) {
    return c.json({ message: 'JSON 또는 TXT 파일만 업로드 가능합니다.' }, 400);
  }

  if (organizationId && assetId) {
    const asset = await prisma.asset.findFirst({
      where: { id: assetId, organizationId },
      select: { id: true },
    });
    if (!asset) {
      return c.json({ message: '지정한 자산은 해당 조직 소속이 아닙니다.' }, 400);
    }
  }

  const MAX_SCAN_FILE_SIZE = 20 * 1024 * 1024; // 20MB
  if (file.size > MAX_SCAN_FILE_SIZE) {
    return c.json({ message: '파일 크기는 20MB를 초과할 수 없습니다.' }, 413);
  }

  const fileBuffer = Buffer.from(await file.arrayBuffer());
  const fileContent = fileBuffer.toString('utf-8');

  // Compute SHA256 hash for integrity verification
  const fileHash = createHash('sha256').update(fileBuffer).digest('hex');

  // Check for duplicate uploads
  const existingUpload = await prisma.scanUpload.findUnique({
    where: { fileHash },
    select: { id: true, createdAt: true },
  });

  if (existingUpload) {
    return c.json({
      message: '이미 업로드된 파일입니다. (중복 방지)',
      duplicate: true,
      existingUploadId: existingUpload.id,
      existingUploadDate: existingUpload.createdAt.toISOString(),
    }, 409);
  }

  const analysis = basicAnalyze(fileContent);

  if (analysis.isValid === false || analysis.summary === 'INVALID_FILE_TYPE') {
    return c.json({
      message: analysis.errorMessage || '올바른 서버 점검 결과 또는 시스템 설정 파일이 아닙니다. 서버 점검을 수행한 결과를 업로드해 주세요.',
    }, 400);
  }

  let scanData: Record<string, unknown>;
  try {
    scanData = JSON.parse(fileContent);
  } catch {
    scanData = { raw: fileContent };
  }

  const findings = analysis.findings;

  // Sanitize findings to prevent XSS
  const sanitizedFindings = sanitizeObject(findings);

  // Sanitize scan data and target
  const sanitizedScanData = sanitizeObject(scanData);
  const target = sanitizeText((sanitizedScanData.target as string) || file.name);
  const score = analysis.score;
  const critical = analysis.critical;
  const high = analysis.high;
  const medium = analysis.medium;
  const low = analysis.low;

  // Build scan result mappings before transaction (read-only, no rollback needed)
  const buildScanResults = async () => {
    const vulnMappings = await prisma.vulnISMSMapping.findMany({
      select: { checkId: true, controlId: true, impactLevel: true },
    });

    const mappingByCheckId = new Map<string, Array<{ controlId: string; impactLevel: string }>>();
    for (const mapping of vulnMappings) {
      if (!mappingByCheckId.has(mapping.checkId)) {
        mappingByCheckId.set(mapping.checkId, []);
      }
      mappingByCheckId.get(mapping.checkId)!.push({
        controlId: mapping.controlId,
        impactLevel: mapping.impactLevel,
      });
    }

    const scanResults: Array<{
      userId: string;
      scanUploadId: string;
      complianceItemId: string;
      linkageType: string;
      relevanceScore: number;
      impactAnalysis: string | null;
      recommendation: string | null;
    }> = [];

    const processedPairs = new Set<string>();
    const controlIdsToLookup = new Set<string>();

    // 1st pass: collect all unique controlIds
    for (const finding of sanitizedFindings) {
      const codeMatch = (finding.title as string)?.match(/^\[([^\]]+)\]/);
      const findingCode = codeMatch ? codeMatch[1] : null;
      if (!findingCode) continue;

      const matchedMappings = mappingByCheckId.get(findingCode) || [];
      for (const matched of matchedMappings) {
        const pairKey = `${findingCode}-${matched.controlId}`;
        if (processedPairs.has(pairKey)) continue;
        processedPairs.add(pairKey);
        controlIdsToLookup.add(matched.controlId);
      }
    }

    // Batch lookup all controls at once (N+1 → 1 query)
    const existingControls = new Set<string>();
    if (controlIdsToLookup.size > 0) {
      const controls = await prisma.iSMSControl.findMany({
        where: { code: { in: Array.from(controlIdsToLookup) } },
        select: { code: true },
      });
      controls.forEach((c) => existingControls.add(c.code));
    }

    // 2nd pass: build scanResults from matched data
    const severityScores: Record<string, number> = {
      critical: 1.0, high: 0.75, medium: 0.5, low: 0.25,
    };

    processedPairs.clear();
    for (const finding of sanitizedFindings) {
      const codeMatch = (finding.title as string)?.match(/^\[([^\]]+)\]/);
      const findingCode = codeMatch ? codeMatch[1] : null;
      if (!findingCode) continue;

      const matchedMappings = mappingByCheckId.get(findingCode) || [];
      for (const matched of matchedMappings) {
        const pairKey = `${findingCode}-${matched.controlId}`;
        if (processedPairs.has(pairKey)) continue;
        processedPairs.add(pairKey);
        if (!existingControls.has(matched.controlId)) continue;

        const severity = (finding.severity as string)?.toLowerCase() || 'medium';
        const relevanceScore = severityScores[severity] || 0.5;

        scanResults.push({
          userId: user.id,
          scanUploadId: '', // filled inside transaction
          complianceItemId: matched.controlId,
          linkageType: 'direct',
          relevanceScore,
          impactAnalysis: finding.description as string || null,
          recommendation: finding.recommendation as string || null,
        });
      }
    }
    return { scanResults, findings: sanitizedFindings };
  };

  const asset = assetId ? await prisma.asset.findUnique({ where: { id: assetId } }) : null;
  const { scanResults } = await buildScanResults();

  try {
    // Atomic transaction: scan upload + results + report all succeed or all rollback
    const scanUpload = await prisma.$transaction(async (tx) => {
      const upload = await tx.scanUpload.create({
        data: {
          userId: user.id,
          organizationId,
          assetId: assetId || null,
          fileName: file.name,
          originalName: target,
          status: 'analyzed',
          score,
          critical,
          high,
          medium,
          low,
          rawResult: JSON.stringify(sanitizedScanData),
          findings: JSON.stringify(sanitizedFindings),
          fileHash,
        },
      });

      if (scanResults.length > 0) {
        await tx.scanResult.createMany({
          data: scanResults.map((r) => ({ ...r, scanUploadId: upload.id })),
          skipDuplicates: true,
        });
      }

      await tx.report.create({
        data: {
          userId: user.id,
          assetId: assetId || null,
          title: `${asset?.name || target} 진단 보고서`,
          type: 'summary',
          content: JSON.stringify({
            scanUploadId: upload.id,
            summary: { score, critical, high, medium, low },
            findings: sanitizedFindings,
            target,
            scannedAt: new Date().toISOString(),
          }),
          status: 'draft',
        },
      });

      // Create Vulnerability records from findings for remediation tracking
      if (sanitizedFindings && sanitizedFindings.length > 0) {
        const vulnerabilityData = sanitizedFindings.map((finding, index: number) => ({
          scanUploadId: upload.id,
          cveId: finding.cveId || null,
          title: finding.title || `취약점 ${index + 1}`,
          description: finding.description || null,
          impact: finding.impact || null,
          recommendation: finding.recommendation || null,
          severity: finding.severity || 'medium',
          effort: finding.effort || null,
          estimatedTime: finding.estimatedTime || null,
          assetName: asset?.name || null,
          remediationStatus: 'PENDING',
        }));

        await tx.vulnerability.createMany({
          data: vulnerabilityData,
          skipDuplicates: true,
        });
      }

      return upload;
    });

    grcScanUploadSuccessesTotal.inc();
    return c.json({
      scan: {
        id: scanUpload.id,
        fileName: scanUpload.fileName,
        originalName: scanUpload.originalName,
        status: scanUpload.status,
        score: scanUpload.score,
        critical: scanUpload.critical,
        high: scanUpload.high,
        medium: scanUpload.medium,
        low: scanUpload.low,
        findings: sanitizedFindings,
        createdAt: scanUpload.createdAt.toISOString(),
      },
    });
  } catch (error) {
    return c.json({
      message: '업로드 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

/**
 * POST /api/scan/from-checklist
 * 보안 점검 체크리스트 결과 → 분석 → ScanUpload/Report 저장.
 */
scan.post('/from-checklist', async (c) => {
  const user = c.get('user');

  try {
    const body = await c.req.json().catch(() => null);
    const { items, assetId, targetName } = body as {
      items: Array<{
        order: number;
        checkItem: string;
        importance: '상' | '중' | '하';
        checkStandard: string;
        result: 'PASS' | 'FAIL' | 'NA' | null;
      }>;
      assetId?: string;
      targetName?: string;
    };

    if (!items || !Array.isArray(items) || items.length === 0) {
      return c.json({ message: '점검 항목 데이터가 없습니다.' }, 400);
    }

    // Analyze checklist results
    const analysis = analyzeChecklistResults(items);

    // Get asset if provided
    const asset = assetId ? await prisma.asset.findUnique({ where: { id: assetId } }) : null;
    const name = targetName || asset?.name || 'Unix 서버 보안 점검';

    // Create scan upload record
    const scanUpload = await prisma.scanUpload.create({
      data: {
        userId: user.id,
        assetId: assetId || null,
        fileName: `checklist-${Date.now()}.json`,
        originalName: `${name} 점검 결과`,
        status: 'analyzed',
        score: analysis.score,
        critical: analysis.critical,
        high: analysis.high,
        medium: analysis.medium,
        low: analysis.low,
        rawResult: JSON.stringify({ checklistItems: items }),
        findings: JSON.stringify(analysis.findings),
      },
    });

    // Create report
    const report = await prisma.report.create({
      data: {
        userId: user.id,
        assetId: assetId || null,
        title: `${name} 보안 점검 보고서`,
        type: 'detailed',
        content: JSON.stringify({
          scanUploadId: scanUpload.id,
          summary: {
            score: analysis.score,
            critical: analysis.critical,
            high: analysis.high,
            medium: analysis.medium,
            low: analysis.low,
          },
          findings: analysis.findings,
          checklistItems: items.map((i) => ({
            order: i.order,
            checkItem: i.checkItem,
            importance: i.importance,
            standard: i.checkStandard,
            result: i.result,
          })),
          target: name,
          scannedAt: new Date().toISOString(),
          source: 'security_checklist',
        }),
        status: 'draft',
        version: '1.0',
      },
    });

    return c.json({
      scan: {
        id: scanUpload.id,
        fileName: scanUpload.fileName,
        originalName: scanUpload.originalName,
        status: scanUpload.status,
        score: scanUpload.score,
        critical: scanUpload.critical,
        high: scanUpload.high,
        medium: scanUpload.medium,
        low: scanUpload.low,
        findings: analysis.findings,
        createdAt: scanUpload.createdAt.toISOString(),
      },
      reportId: report.id,
    });
  } catch (error) {
    return c.json({
      message: '보고서 생성 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

export default scan;
