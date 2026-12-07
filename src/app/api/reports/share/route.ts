import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { v4 as uuidv4 } from 'uuid';
import { requirePlan } from '@/lib/plan-guard';

// POST /api/reports/share - Create a shareable link for a report
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
    }
    const denied = await requirePlan('PRO');
    if (denied) return denied;

    const body = await req.json();
    const { reportId, expiresInHours = 168, allowDownload = true } = body; // Default 7 days

    if (!reportId) {
      return NextResponse.json({ message: '보고서 ID가 필요합니다.' }, { status: 400 });
    }

    // Verify report ownership
    const report = await prisma.report.findFirst({
      where: { id: reportId, userId: session.user.id },
    });

    if (!report) {
      return NextResponse.json({ message: '보고서를 찾을 수 없습니다.' }, { status: 404 });
    }

    // Create share token
    const token = uuidv4();
    const expiresAt = new Date(Date.now() + expiresInHours * 60 * 60 * 1000);

    // Store share info in report content or create a separate share model
    // For simplicity, we'll add a shareTokens field to the report content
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

    return NextResponse.json({
      shareUrl,
      token,
      expiresAt: expiresAt.toISOString(),
      allowDownload,
    });
  } catch (error) {
    console.error('[Create Share Link Error]', error);
    return NextResponse.json({ message: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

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

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const token = searchParams.get('token');

    if (!token) {
      return NextResponse.json({ message: '공유 토큰이 필요합니다.' }, { status: 400 });
    }

    // Find report with this share token (filter in-memory since content is String, not Json)
    const allReports = await prisma.report.findMany({
      where: {},
      select: { id: true, title: true, content: true, type: true, createdAt: true, userId: true },
    });

    // Filter reports that contain the share token in their content
    const reports = allReports.filter((r) => {
      try {
        const c = JSON.parse(r.content || '{}') as ReportContent;
        return c.shareTokens?.some((s) => s.token === token);
      } catch { return false; }
    });

    let sharedReport = null;
    let shareInfo = null;

    for (const report of reports) {
      try {
        const content = JSON.parse(report.content || '{}') as ReportContent;
        const shareTokens = content.shareTokens || [];
        const match = shareTokens.find((s) => s.token === token);
        if (match) {
          if (new Date(match.expiresAt) < new Date()) {
            return NextResponse.json({ message: '만료된 공유 링크입니다.' }, { status: 410 });
          }
          sharedReport = report;
          shareInfo = match;
          break;
        }
      } catch { continue; }
    }

    if (!sharedReport || !shareInfo) {
      return NextResponse.json({ message: '유효하지 않은 공유 링크입니다.' }, { status: 404 });
    }

    let parsedContent = null;
    try {
      parsedContent = JSON.parse(sharedReport.content);
    } catch { /* ignore */ }

    return NextResponse.json({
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
    return NextResponse.json({ message: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

// DELETE /api/reports/share?token=X - Revoke share link
export async function DELETE(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
    }
    const denied = await requirePlan('PRO');
    if (denied) return denied;

    const { searchParams } = new URL(req.url);
    const token = searchParams.get('token');

    if (!token) {
      return NextResponse.json({ message: '공유 토큰이 필요합니다.' }, { status: 400 });
    }

    const userReports = await prisma.report.findMany({
      where: { userId: session.user.id },
      select: { id: true, content: true },
    });

    const reports = userReports.filter((r) => {
      try {
        const c = JSON.parse(r.content || '{}') as ReportContent;
        return c.shareTokens?.some((s) => s.token === token);
      } catch { return false; }
    });

    for (const report of reports) {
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
          return NextResponse.json({ message: '공유 링크가 해제되었습니다.' });
        }
      } catch { continue; }
    }

    return NextResponse.json({ message: '공유 링크를 찾을 수 없습니다.' }, { status: 404 });
  } catch (error) {
    console.error('[Revoke Share Link Error]', error);
    return NextResponse.json({ message: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}