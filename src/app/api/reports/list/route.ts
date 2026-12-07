import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import type { Prisma } from '@prisma/client';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { requirePlan } from '@/lib/plan-guard';
import { resolveWorkspace, WorkspaceError } from '@/lib/grc/tenancy';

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

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증 필요' }, { status: 401 });
  }
  const denied = await requirePlan('PRO');
  if (denied) return denied;

  try {
    const { searchParams } = new URL(req.url);
    const organizationId = searchParams.get('organizationId') ?? undefined;
    let reportWhere: Record<string, unknown> = { userId: session.user.id };
    if (organizationId) {
      try {
        const ws = await resolveWorkspace(session.user.id, { organizationId });
        if (ws.organizationId) {
          reportWhere = { asset: { organizationId: ws.organizationId } };
        }
      } catch (error) {
        if (error instanceof WorkspaceError) {
          return NextResponse.json({ message: error.message }, { status: 403 });
        }
        throw error;
      }
    }

    const reports = await prisma.report.findMany({
      where: reportWhere,
      orderBy: { createdAt: 'desc' },
      include: { asset: { select: { name: true, type: true, address: true } } },
    });

    // Group by assetId
    const groupedMap: Record<string, ReportGroup> = {};

    for (const report of reports) {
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
    return NextResponse.json({ 
      reports,
      groups,
      totalReports: reports.length,
      totalGroups: groups.length,
    });
  } catch (error) {
    console.error('Failed to fetch report list:', error);
    return NextResponse.json({ error: '보고서 목록을 불러오지 못했습니다.' }, { status: 500 });
  }
}