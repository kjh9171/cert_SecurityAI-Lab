import { Hono } from 'hono';
import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { resolveWorkspace, WorkspaceError } from '../lib/tenancy';
import { requireSession } from '../middleware/auth';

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

export default scan;
