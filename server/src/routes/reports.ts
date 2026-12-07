import { Hono } from 'hono';
import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { meetsPlan, normalizePlan } from '../lib/plan-guard';
import { resolveWorkspace, WorkspaceError } from '../lib/tenancy';
import { requireSession } from '../middleware/auth';

type ReportWithAsset = Prisma.ReportGetPayload<{
  include: { asset: { select: { name: true; type: true; address: true } } };
}>;

interface ReportGroup {
  assetId: string;
  assetName: string;
  assetType: string;
  assetAddress: string;
  reports: ReportWithAsset[];
  latestDate: string;
  earliestDate: string;
  reportCount: number;
  publishedCount: number;
  draftCount: number;
  similarityScore: number;
}

const reports = new Hono();

reports.use('*', requireSession);

// GET /api/reports/list
reports.get('/list', async (c) => {
  const user = c.get('user');

  // requirePlan('PRO') 인라인 포팅 — server plan-guard 에는 requirePlan 이 없음
  const plan = normalizePlan(user.plan);
  if (!meetsPlan(plan, 'PRO')) {
    return c.json(
      {
        message: 'Pro 플랜에서만 이용 가능한 기능입니다.',
        code: 'PLAN_REQUIRED',
        requiredPlan: 'PRO',
        currentPlan: plan,
        upgrade: true,
      },
      403
    );
  }

  try {
    const organizationId = c.req.query('organizationId') ?? undefined;
    let reportWhere: Prisma.ReportWhereInput = { userId: user.id };
    if (organizationId) {
      try {
        const ws = await resolveWorkspace(user.id, { organizationId });
        if (ws.organizationId) {
          reportWhere = { asset: { organizationId: ws.organizationId } };
        }
      } catch (error) {
        if (error instanceof WorkspaceError) {
          return c.json({ message: error.message }, 403);
        }
        throw error;
      }
    }

    const reportList = await prisma.report.findMany({
      where: reportWhere,
      orderBy: { createdAt: 'desc' },
      include: { asset: { select: { name: true, type: true, address: true } } },
    });

    // Group by assetId
    const groupedMap: Record<string, ReportGroup> = {};

    for (const report of reportList) {
      const assetId = report.assetId || 'unassigned';
      const assetName = report.asset?.name || '미지정 자산';
      const assetType = report.asset?.type || '알 수 없음';
      const assetAddress = report.asset?.address || '';

      if (!groupedMap[assetId]) {
        groupedMap[assetId] = {
          assetId,
          assetName,
          assetType,
          assetAddress,
          reports: [],
          latestDate: report.createdAt.toISOString(),
          earliestDate: report.createdAt.toISOString(),
          reportCount: 0,
          publishedCount: 0,
          draftCount: 0,
          similarityScore: 0,
        };
      }

      const group = groupedMap[assetId];
      group.reports.push(report);
      group.reportCount++;

      if (report.status === 'published') {
        group.publishedCount++;
      } else {
        group.draftCount++;
      }

      // Update latest/earliest dates
      if (new Date(report.createdAt) > new Date(group.latestDate)) {
        group.latestDate = report.createdAt.toISOString();
      }
      if (new Date(report.createdAt) < new Date(group.earliestDate)) {
        group.earliestDate = report.createdAt.toISOString();
      }
    }

    // Calculate similarity scores based on report type consistency
    for (const group of Object.values(groupedMap)) {
      if (group.reports.length > 1) {
        const types = group.reports.map(r => r.type);
        const uniqueTypes = new Set(types);
        // Higher score = more similar (fewer unique types)
        group.similarityScore = Math.max(0, 100 - (uniqueTypes.size - 1) * 20);
      } else {
        group.similarityScore = 100;
      }
    }

    const groups = Object.values(groupedMap).sort((a, b) =>
      new Date(b.latestDate).getTime() - new Date(a.latestDate).getTime()
    );

    // Also return flat list for backward compatibility
    return c.json({
      reports: reportList,
      groups,
      totalReports: reportList.length,
      totalGroups: groups.length,
    });
  } catch (error) {
    console.error('Failed to fetch report list:', error);
    return c.json({ error: '보고서 목록을 불러오지 못했습니다.' }, 500);
  }
});

export default reports;
