import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const format = searchParams.get('format') || 'json';
    const diagnosticId = searchParams.get('diagnosticId');

    const where: Record<string, unknown> = { userId: session.user.id };
    if (diagnosticId) where.diagnosticId = diagnosticId;

    const evaluations = await prisma.evaluation.findMany({
      where,
      include: {
        diagnostic: {
          select: { ipAddress: true, osInfo: true, hostname: true, createdAt: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (format === 'csv') {
      const headers = ['id', 'checkId', '원본심각도', '조정심각도', '컴플라이언스', '평가설명', '조치계획', '담당자', '완료여부', '검증여부', '진단IP', 'OS', '평가일시'];
      const rows = evaluations.map(e => [
        e.id,
        e.checkId,
        e.originalSeverity,
        e.adjustedSeverity || '',
        e.complianceStatus || '',
        e.situationDesc || '',
        e.remediationPlan || '',
        e.ownerName || '',
        e.isCompleted ? 'Y' : 'N',
        e.isVerified ? 'Y' : 'N',
        e.diagnostic?.ipAddress || '',
        (() => { try { const o = JSON.parse(e.diagnostic?.osInfo || '{}'); return o.osName || o.osType || e.diagnostic?.osInfo || ''; } catch { return e.diagnostic?.osInfo || ''; } })(),
        e.createdAt.toISOString(),
      ]);

      const csvContent = [
        headers.join(','),
        ...rows.map(r => r.map(v => `"${v.replace(/"/g, '""')}"`).join(',')),
      ].join('\n');

      return new NextResponse(csvContent, {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="evaluations_export_${Date.now()}.csv"`,
        },
      });
    }

    const exportData = evaluations.map(e => ({
      id: e.id,
      checkId: e.checkId,
      originalSeverity: e.originalSeverity,
      adjustedSeverity: e.adjustedSeverity,
      complianceStatus: e.complianceStatus,
      situationDesc: e.situationDesc,
      remediationPlan: e.remediationPlan,
      ownerName: e.ownerName,
      isCompleted: e.isCompleted,
      isVerified: e.isVerified,
      ismsControls: e.ismsControls,
      diagnosticIp: e.diagnostic?.ipAddress,
      diagnosticOs: (() => { try { const o = JSON.parse(e.diagnostic?.osInfo || '{}'); return o.osName || o.osType || e.diagnostic?.osInfo; } catch { return e.diagnostic?.osInfo; } })(),
      diagnosticDate: e.diagnostic?.createdAt,
      evaluatedAt: e.createdAt,
      updatedAt: e.updatedAt,
    }));

    return NextResponse.json({ evaluations: exportData, total: exportData.length });
  } catch (error) {
    console.error('[Evaluation Export Error]', error);
    return NextResponse.json({ message: '내보내기 중 오류가 발생했습니다.' }, { status: 500 });
  }
}
