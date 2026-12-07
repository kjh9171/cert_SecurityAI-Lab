import { Hono } from 'hono';
import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { v4 as uuidv4 } from 'uuid';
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

// POST /api/reports/share - Create a shareable link for a report
reports.post('/share', async (c) => {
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
    const body = (await c.req.json().catch(() => null)) as {
      reportId?: string;
      expiresInHours?: number;
      allowDownload?: boolean;
    } | null;
    const { reportId, expiresInHours = 168, allowDownload = true } = body ?? {}; // Default 7 days

    if (!reportId) {
      return c.json({ message: '보고서 ID가 필요합니다.' }, 400);
    }

    // Verify report ownership
    const report = await prisma.report.findFirst({
      where: { id: reportId, userId: user.id },
    });

    if (!report) {
      return c.json({ message: '보고서를 찾을 수 없습니다.' }, 404);
    }

    // Create share token
    const token = uuidv4();
    const expiresAt = new Date(Date.now() + expiresInHours * 60 * 60 * 1000);

    // Store share info in report content (content is a String column)
    const currentContent = JSON.parse(report.content || '{}');
    const shareTokens = currentContent.shareTokens || [];

    shareTokens.push({
      token,
      expiresAt: expiresAt.toISOString(),
      allowDownload,
      createdAt: new Date().toISOString(),
    });

    const updatedContent = { ...currentContent, shareTokens };

    await prisma.report.update({
      where: { id: reportId },
      data: { content: JSON.stringify(updatedContent) },
    });

    const shareUrl = `${process.env.CLIENT_URL || 'http://localhost:3001'}/reports/shared/${token}`;

    return c.json({
      shareUrl,
      token,
      expiresAt: expiresAt.toISOString(),
      allowDownload,
    });
  } catch (error) {
    console.error('[Create Share Link Error]', error);
    return c.json({ message: '서버 오류가 발생했습니다.' }, 500);
  }
});

// GET /api/reports/share?token=X - Validate and get shared report
type ShareToken = {
  token: string;
  expiresAt: string;
  allowDownload?: boolean;
};

type ReportContent = {
  shareTokens?: ShareToken[];
  [key: string]: unknown;
};

reports.get('/share', async (c) => {
  try {
    const token = c.req.query('token');

    if (!token) {
      return c.json({ message: '공유 토큰이 필요합니다.' }, 400);
    }

    // Find report with this share token (filter in-memory since content is String, not Json)
    const allReports = await prisma.report.findMany({
      where: {},
      select: { id: true, title: true, content: true, type: true, createdAt: true, userId: true },
    });

    // Filter reports that contain the share token in their content
    const matchingReports = allReports.filter((r) => {
      try {
        const content = JSON.parse(r.content || '{}') as ReportContent;
        return content.shareTokens?.some((s) => s.token === token);
      } catch {
        return false;
      }
    });

    let sharedReport: (typeof allReports)[number] | null = null;
    let shareInfo: ShareToken | null = null;

    for (const report of matchingReports) {
      try {
        const content = JSON.parse(report.content || '{}') as ReportContent;
        const shareTokens = content.shareTokens || [];
        const match = shareTokens.find((s) => s.token === token);
        if (match) {
          if (new Date(match.expiresAt) < new Date()) {
            return c.json({ message: '만료된 공유 링크입니다.' }, 410);
          }
          sharedReport = report;
          shareInfo = match;
          break;
        }
      } catch {
        continue;
      }
    }

    if (!sharedReport || !shareInfo) {
      return c.json({ message: '유효하지 않은 공유 링크입니다.' }, 404);
    }

    let parsedContent = null;
    try {
      parsedContent = JSON.parse(sharedReport.content);
    } catch {
      /* ignore */
    }

    return c.json({
      report: {
        id: sharedReport.id,
        title: sharedReport.title,
        type: sharedReport.type,
        content: parsedContent,
        createdAt: sharedReport.createdAt.toISOString(),
      },
      shareInfo: {
        allowDownload: shareInfo.allowDownload,
        expiresAt: shareInfo.expiresAt,
      },
    });
  } catch (error) {
    console.error('[Get Shared Report Error]', error);
    return c.json({ message: '서버 오류가 발생했습니다.' }, 500);
  }
});

// DELETE /api/reports/share?token=X - Revoke share link
reports.delete('/share', async (c) => {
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
    const token = c.req.query('token');

    if (!token) {
      return c.json({ message: '공유 토큰이 필요합니다.' }, 400);
    }

    const userReports = await prisma.report.findMany({
      where: { userId: user.id },
      select: { id: true, content: true },
    });

    const matchingReports = userReports.filter((r) => {
      try {
        const content = JSON.parse(r.content || '{}') as ReportContent;
        return content.shareTokens?.some((s) => s.token === token);
      } catch {
        return false;
      }
    });

    for (const report of matchingReports) {
      try {
        const content = JSON.parse(report.content || '{}') as ReportContent;
        const shareTokens = content.shareTokens || [];
        const filtered = shareTokens.filter((s) => s.token !== token);
        if (filtered.length !== shareTokens.length) {
          content.shareTokens = filtered;
          await prisma.report.update({
            where: { id: report.id },
            data: { content: JSON.stringify(content) },
          });
          return c.json({ message: '공유 링크가 해제되었습니다.' });
        }
      } catch {
        continue;
      }
    }

    return c.json({ message: '공유 링크를 찾을 수 없습니다.' }, 404);
  } catch (error) {
    console.error('[Revoke Share Link Error]', error);
    return c.json({ message: '서버 오류가 발생했습니다.' }, 500);
  }
});

export default reports;
