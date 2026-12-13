import { Hono } from 'hono';
import type { Prisma } from '@prisma/client';
import { createHash } from 'crypto';
import { prisma } from '../lib/prisma.js';
import { resolveWorkspace, resolveUserOrgIds, assertAssetAccess, WorkspaceError, canWrite, type WorkspaceContext } from '../lib/tenancy.js';

/** 자산 ID를 조회하되 소속 워크스페이스가 아니면 없는 것으로 처리한다(타 조직 자산명 유출 방지). */
async function scopedAsset(userId: string, assetId: string | null) {
  if (!assetId) return null;
  const asset = await prisma.asset.findUnique({ where: { id: assetId }, select: { id: true, userId: true, organizationId: true, name: true, type: true, address: true, os: true } });
  if (!asset) return null;
  try {
    await assertAssetAccess(userId, asset, 'write');
    return asset;
  } catch {
    return null;
  }
}
import { requireSession } from '../middleware/auth.js';
import { checkDiagnosticLimit } from '../lib/plan-guard.js';
import { basicAnalyze, analyzeChecklistResults, analyzeScanContent } from '../lib/ai.js';
import { sanitizeObject, sanitizeText } from '../lib/sanitize.js';
import { grcScanUploadSuccessesTotal } from '../lib/metrics.js';
import { sendMail } from '../lib/mailer.js';
import { logActivity } from '../lib/activity.js';
import { sendTelegramAlert } from '../lib/telegram.js';
import { notifyDiagnosticComplete } from '../lib/notifications.js';
import {
  extractOSInfo,
  searchRelatedCVEs,
  saveCVEFindings,
  generateCVEFindingSummary,
} from '../lib/cve-analyzer.js';
import { generateUnifiedReport } from '../lib/report-generator.js';
import { extractKisaFindingRowsFromJson } from '../lib/kisa-parser.js';
import { scanResultSchema, stripControlChars } from '../lib/scan-result-schema.js';
import {
  generateScriptForAssetType,
  getAllScriptMeta,
  getSupportedDistros,
  type LinuxDistro,
  getKisaScript,
  listKisaScripts,
} from '../lib/script-generator.js';

const MAX_FILE_SIZE = 20 * 1024 * 1024;
const ALLOWED_MIME_TYPES = ['application/json', 'text/plain', 'application/octet-stream'];
const ALLOWED_EXTENSIONS = ['.json', '.txt'];

const scan = new Hono();

scan.use('*', requireSession);

const PARSE_MAX_FILE_SIZE = 5 * 1024 * 1024;
const PARSE_ALLOWED_MIME = ['application/json', 'text/json', 'text/plain', 'application/octet-stream'];

/**
 * POST /api/scan/parse
 * 진단 결과 JSON 파일을 엄격한 스키마로 검증하고 정규화된 결과를 반환한다.
 * (multipart/form-data, field: file)
 */
scan.post('/parse', async (c) => {
  const user = c.get('user');
  let workspace: WorkspaceContext;
  try {
    workspace = await resolveWorkspace(user.id);
  } catch (error) {
    if (error instanceof WorkspaceError) {
      return c.json({ message: error.message }, 403);
    }
    throw error;
  }

  const contentType = c.req.header('content-type') ?? '';
  if (!contentType.toLowerCase().includes('multipart/form-data')) {
    return c.json({ message: 'multipart/form-data 형식으로 업로드해주세요.' }, 415);
  }

  const body = await c.req.parseBody();
  const file = body['file'];
  if (!(file instanceof File)) {
    return c.json({ message: 'file 필드에 JSON 파일을 첨부해주세요.' }, 400);
  }
  if (!file.name.toLowerCase().endsWith('.json')) {
    return c.json({ message: '.json 확장자만 업로드할 수 있습니다.' }, 415);
  }
  if (file.size > PARSE_MAX_FILE_SIZE) {
    return c.json({ message: '진단 결과 파일은 최대 5MB까지 지원합니다.' }, 413);
  }
  if (file.type && !PARSE_ALLOWED_MIME.includes(file.type)) {
    return c.json({ message: `지원하지 않는 MIME 타입입니다: ${file.type}` }, 415);
  }

  const text = await file.text();
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return c.json({ message: 'JSON 파싱에 실패했습니다. 파일 형식을 확인하세요.' }, 400);
  }

  const parsed = scanResultSchema.safeParse(json);
  if (!parsed.success) {
    return c.json(
      {
        message: '진단 결과 스키마 검증에 실패했습니다.',
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join('.') || 'root',
          message: issue.message,
        })),
      },
      422,
    );
  }

  const tenantKey = workspace.organizationId ?? workspace.userId;
  return c.json({
    meta: {
      hostname: parsed.data.meta.hostname,
      ip: parsed.data.meta.ip,
      os: parsed.data.meta.os,
      scannedAt: parsed.data.meta.scanned_at ?? new Date().toISOString(),
      scriptVersion: parsed.data.meta.script_version ?? 'unknown',
    },
    results: parsed.data.results.map((item) => ({
      code: item.code,
      category: item.category,
      title: item.title,
      severity: item.severity,
      status: item.status,
      // 원문은 텍스트로만 보관한다. 클라이언트는 dangerouslySetInnerHTML 없이 렌더링한다.
      evidence: stripControlChars(item.evidence),
      remediation: stripControlChars(item.remediation),
    })),
    tenantId: `tenant_${tenantKey}`,
    organizationId: `org_${tenantKey}`,
  });
});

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

  const asset = await scopedAsset(user.id, assetId ?? null); // 접근 가능한 자산만 이름 사용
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
 * POST /api/scan/upload
 * 진단 결과 파일 업로드 → AI 분석 → ScanUpload/Vulnerability/Finding/Report 저장.
 */
scan.post('/upload', async (c) => {
  const user = c.get('user');

  const limitCheck = await checkDiagnosticLimit(user.id);
  if (!limitCheck.allowed) {
    return c.json({
      message: 'Free 플랜은 진단 1회까지 가능합니다. Pro 플랜으로 업그레이드하세요.',
      code: 'PLAN_LIMIT',
    }, 403);
  }

  const formData = await c.req.formData();
  const file = formData.get('file') as File;
  const assetId = formData.get('assetId') as string | null;
  if (!file) {
    return c.json({ message: '파일이 없습니다.' }, 400);
  }

  const fileName = file.name.toLowerCase();
  const hasValidExtension = ALLOWED_EXTENSIONS.some(ext => fileName.endsWith(ext));
  if (!hasValidExtension) {
    return c.json({
      message: `허용되지 않는 파일 형식입니다. ${ALLOWED_EXTENSIONS.join(', ')} 파일만 업로드 가능합니다.`,
    }, 400);
  }

  if (file.type && !ALLOWED_MIME_TYPES.includes(file.type)) {
    return c.json({
      message: '파일 형식이 올바르지 않습니다. 텍스트 또는 JSON 파일만 업로드 가능합니다.',
    }, 400);
  }

  if (file.size > MAX_FILE_SIZE) {
    return c.json({
      message: `파일 크기가 너무 큽니다. 최대 ${MAX_FILE_SIZE / 1024 / 1024}MB까지 업로드 가능합니다. (현재: ${(file.size / 1024 / 1024).toFixed(1)}MB)`,
    }, 400);
  }

  const fileBuffer = Buffer.from(await file.arrayBuffer());
  if (fileName.endsWith('.json')) {
    try {
      const preview = fileBuffer.toString('utf-8').trim();
      if (preview.length === 0) {
        return c.json({ message: '파일이 비어 있습니다.' }, 400);
      }
      JSON.parse(preview);
    } catch {
      return c.json({
        message: 'JSON 파일 형식이 올바르지 않습니다. 유효한 JSON 형식의 파일을 업로드해주세요.',
      }, 400);
    }
  }

  const fileContent = fileBuffer.toString('utf-8');

  const analysis = await analyzeScanContent(fileContent, file.name);

  if (analysis.isValid === false || analysis.summary === 'INVALID_FILE_TYPE') {
    return c.json({
      message: analysis.errorMessage || '올바른 서버 점검 결과 또는 시스템 설정 파일이 아닙니다. 서버 점검을 수행한 결과를 업로드해 주세요.',
      code: 'INVALID_FILE_TYPE',
    }, 400);
  }

  const osInfo = extractOSInfo(fileContent);
  const relatedCVEs = await searchRelatedCVEs(
    osInfo,
    (analysis.findings || []).map((f) => String((f as { title?: unknown }).title || ''))
  );
  const cveSummary = generateCVEFindingSummary(relatedCVEs);

  try {
    const scanUpload = await prisma.scanUpload.create({
      data: {
        userId: user.id,
        assetId: assetId || null,
        fileName: file.name,
        originalName: file.name,
        status: 'analyzed',
        score: analysis.score,
        critical: analysis.critical,
        high: analysis.high,
        medium: analysis.medium,
        low: analysis.low,
        rawResult: JSON.stringify({ raw: fileContent.slice(0, 50000), osInfo }),
        findings: JSON.stringify(analysis.findings),
      },
    });

    const asset = await scopedAsset(user.id, assetId ?? null); // 접근 가능한 자산만 이름 사용

    // Create Vulnerability records from findings for remediation tracking
    if (analysis.findings && analysis.findings.length > 0) {
      const vulnerabilityData = (analysis.findings as Array<Record<string, unknown>>).map((finding, index) => ({
        scanUploadId: scanUpload.id,
        cveId: (finding.cveId as string | undefined) || null,
        title: (finding.title as string | undefined) || `취약점 ${index + 1}`,
        description: (finding.description as string | undefined) || null,
        impact: (finding.impact as string | undefined) || null,
        recommendation: (finding.recommendation as string | undefined) || null,
        severity: (finding.severity as string | undefined) || 'medium',
        effort: (finding.effort as string | undefined) || null,
        estimatedTime: (finding.estimatedTime as string | undefined) || null,
        assetName: asset?.name || null,
        remediationStatus: 'PENDING',
      }));

      await prisma.vulnerability.createMany({
        data: vulnerabilityData,
        skipDuplicates: true,
      });
    }

    try {
      const { codes: kisaControlCodes, rows: kisaFindingRows } =
        extractKisaFindingRowsFromJson(fileContent);
      if (kisaControlCodes.length > 0) {
        const kisaControls = await prisma.kisaControl.findMany({
          where: { code: { in: kisaControlCodes } },
          select: { id: true, code: true },
        });
        const codeToId = new Map(kisaControls.map((kc) => [kc.code, kc.id]));
        const findingRows = kisaFindingRows
          .filter((f) => codeToId.has(f.controlCode))
          .map((f) => ({
            scanUploadId: scanUpload.id,
            controlCode: f.controlCode,
            controlName: f.controlName,
            category: f.category,
            severity: f.severity,
            title: f.title,
            description: f.description,
            recommendation: f.recommendation,
            evidence: f.evidence,
            status: f.status,
            scriptName: f.scriptName,
            kisaControlId: codeToId.get(f.controlCode) || null,
          }));
        if (findingRows.length > 0) {
          await prisma.finding.createMany({ data: findingRows });
        }
      }
    } catch (parseErr) {
      if (!(parseErr instanceof SyntaxError)) {
        console.warn('[scan/upload] KISA 파싱 실패 (무시):', parseErr);
      }
    }

    await saveCVEFindings(user.id, scanUpload.id, relatedCVEs, osInfo);

    // Send notification emails upon scan completion
    try {
      const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
      if (dbUser && dbUser.email) {
        await sendMail(
          dbUser.email,
          `Scan Completed: ${asset?.name || file.name}`,
          `<p>Your scan for <strong>${asset?.name || file.name}</strong> has completed.</p>`
        );
        if (analysis.critical > 0 || analysis.high > 0) {
          await sendMail(
            dbUser.email,
            `High/Critical Vulnerabilities Found`,
            `<p>Scan found ${analysis.critical} critical and ${analysis.high} high vulnerabilities on <strong>${asset?.name || file.name}</strong>.</p>`
          );
        }
      }
    } catch (e) {
      console.error('Notification send failed:', e);
    }

    // 활동 로그 기록
    await logActivity({
      userId: user.id,
      type: 'SCAN_UPLOAD',
      action: '진단 결과 업로드',
      target: `점수: ${analysis.score}점, 치명: ${analysis.critical}, 높음: ${analysis.high}`,
    });

    // Send Telegram alert for critical scan findings
    if (analysis.critical > 0 || analysis.high > 0) {
      const userName = user.name || user.email || '알 수 없음';
      sendTelegramAlert(
        `🚨 <b>취약점 발견 알림</b>\n\n👤 사용자: ${userName}\n📄 파일: ${file.name}\n📊 점수: ${analysis.score}점\n🔴 치명: ${analysis.critical}건\n🟠 높음: ${analysis.high}건\n🔵 보통: ${analysis.medium}건\n⚪ 낮음: ${analysis.low}건\n\n⏱ ${new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })}`
      ).catch(() => {});
    }

    // Create in-app notification for diagnostic completion
    try {
      await notifyDiagnosticComplete(
        user.id,
        scanUpload.id,
        asset?.name || file.name
      );
    } catch {
      // 알림 생성 실패는 주요 로직에 영향 없음
    }

    let unifiedReportContent: Record<string, unknown> = {};
    try {
      const unifiedReport = await generateUnifiedReport({
        scanUploadId: scanUpload.id,
        targetName: asset?.name || file.name,
        assetType: asset?.type || 'SERVER',
        assetAddress: asset?.address || '',
      });
      unifiedReportContent = {
        scanUploadId: scanUpload.id,
        reportId: unifiedReport.reportId,
        title: unifiedReport.title,
        targetName: unifiedReport.targetName,
        assetType: unifiedReport.assetType,
        assetAddress: unifiedReport.assetAddress,
        diagnosisDate: unifiedReport.diagnosisDate,
        score: unifiedReport.score,
        complianceRate: unifiedReport.complianceRate,
        totalItems: unifiedReport.totalItems,
        passedItems: unifiedReport.passedItems,
        failedItems: unifiedReport.failedItems,
        naItems: unifiedReport.naItems,
        severityCounts: unifiedReport.severityCounts,
        checkResults: unifiedReport.checkResults,
        ismsMappings: unifiedReport.ismsMappings,
        remediationList: unifiedReport.remediationList,
        cveAnalysis: {
          total: cveSummary.total,
          critical: cveSummary.critical,
          high: cveSummary.high,
          medium: cveSummary.medium,
          low: cveSummary.low,
          topCVEs: cveSummary.topCVEs,
        },
        osInfo,
        target: file.name,
        findings: analysis.findings,
        scannedAt: new Date().toISOString(),
        generatedAt: unifiedReport.generatedAt,
        overallAssessment: analysis.summary || '',
      };
    } catch {
      // Fallback: 기본 포맷으로 생성
      unifiedReportContent = {
        scanUploadId: scanUpload.id,
        summary: {
          score: analysis.score,
          critical: analysis.critical,
          high: analysis.high,
          medium: analysis.medium,
          low: analysis.low,
        },
        findings: analysis.findings,
        target: file.name,
        scannedAt: new Date().toISOString(),
        osInfo,
        cveAnalysis: {
          total: cveSummary.total,
          critical: cveSummary.critical,
          high: cveSummary.high,
          medium: cveSummary.medium,
          low: cveSummary.low,
          topCVEs: cveSummary.topCVEs,
        },
      };
    }

    await prisma.report.create({
      data: {
        userId: user.id,
        assetId: assetId || null,
        title: `${asset?.name || file.name} 진단 보고서`,
        type: 'vulnerability_assessment',
        content: JSON.stringify(unifiedReportContent),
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
        aiAnalysis: analysis.summary,
        cveAnalysis: {
          total: cveSummary.total,
          critical: cveSummary.critical,
          high: cveSummary.high,
          topCVEs: cveSummary.topCVEs.slice(0, 5),
        },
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
    const asset = await scopedAsset(user.id, assetId ?? null); // 접근 가능한 자산만 이름 사용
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

/**
 * GET /api/scan/script
 * 자산 유형별 진단 스크립트 다운로드.
 * - ?type=SERVER: 해당 자산 유형의 진단 스크립트 파일 다운로드
 * - ?type=SERVER&meta=true: 스크립트 메타데이터만 반환 (파일 내용 제외)
 * - ?type=SERVER&distro=ubuntu: 특정 리눅스 배포판용 스크립트 생성
 * - ?listDistros=true: 지원 배포판 목록
 * - ?all=true: 모든 스크립트 메타데이터
 * - ?kisa=true[&domain=server-linux]: KISA 정적 스크립트 서빙
 */
scan.get('/script', async (c) => {
  const user = c.get('user');
  if (!user?.id) {
    return c.json({ message: '인증이 필요합니다.' }, 401);
  }

  const type = c.req.query('type') || 'SERVER';
  const metaOnly = c.req.query('meta') === 'true';
  const allMeta = c.req.query('all') === 'true';
  const distro = c.req.query('distro') as LinuxDistro | undefined;
  const listDistros = c.req.query('listDistros') === 'true';
  const kisa = c.req.query('kisa') === 'true';
  const kisaDomain = c.req.query('domain');

  // 지원 배포판 목록 조회
  if (listDistros) {
    return c.json({ distros: getSupportedDistros() });
  }

  // 모든 스크립트 메타데이터 조회
  if (allMeta) {
    const allScripts = await getAllScriptMeta();
    return c.json(allScripts);
  }

  // KISA 정적 스크립트 서빙 (디스크의 scripts/kisa-*.*)
  if (kisa) {
    if (!kisaDomain) {
      return c.json({ kisaScripts: listKisaScripts() });
    }
    const script = getKisaScript(kisaDomain);
    if (!script) {
      return c.json(
        { message: `KISA domain '${kisaDomain}' not found or script not on disk.` },
        404,
      );
    }
    if (metaOnly) {
      const { content: _content, ...meta } = script;
      void _content;
      return c.json(meta);
    }
    return c.body(script.content, 200, {
      'Content-Type': script.contentType,
      'Content-Disposition': `attachment; filename="${script.fileName}"`,
      'X-Script-Domain': script.domain,
      'X-Script-Checksum-Sha256': script.checksumSha256,
      'X-Script-File-Size': String(script.fileSize),
      'X-Script-Label': encodeURIComponent(script.label),
    });
  }

  // DB 기반 스크립트 동적 생성
  const script = await generateScriptForAssetType(type, distro || undefined);

  if (!script) {
    return c.json({
      message: `[${type}] 자산 유형에 대한 활성 스크립트가 없습니다. 관리자 대시보드에서 스크립트를 등록해주세요.`,
      fallback: true,
    }, 404);
  }

  // 메타데이터만 요청한 경우
  if (metaOnly) {
    return c.json({
      fileName: script.fileName,
      version: script.version,
      checksumSha256: script.checksumSha256,
      description: script.description,
      fileSize: script.fileSize,
      itemCount: script.itemCount,
      updatedAt: script.updatedAt,
    });
  }

  // 스크립트 파일 다운로드 응답
  const contentType = type === 'ENDPOINT' ? 'text/x-powershell' : 'text/x-sh';
  return c.body(script.content, 200, {
    'Content-Type': contentType,
    'Content-Disposition': `attachment; filename="${script.fileName}"`,
    'X-Script-Version': script.version,
    'X-Script-Checksum-Sha256': script.checksumSha256,
    'X-Script-Item-Count': String(script.itemCount),
    'X-Script-Description': encodeURIComponent(script.description),
  });
});

export default scan;
