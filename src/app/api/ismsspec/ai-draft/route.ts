import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { generateISMSDraft } from '@/lib/ai';

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { controlCode } = body;

    if (!controlCode) {
      return NextResponse.json({ message: '통제항목 코드(controlCode)는 필수입니다.' }, { status: 400 });
    }

    // Fetch ISMS control info
    const control = await prisma.iSMSControl.findUnique({
      where: { code: controlCode },
    });

    if (!control) {
      return NextResponse.json({ message: '존재하지 않는 통제항목입니다.' }, { status: 404 });
    }

    // Fetch related vulnerabilities from latest diagnostics
    const mappings = await prisma.vulnISMSMapping.findMany({
      where: { controlId: controlCode },
    });

    const relatedCheckIds = Array.from(new Set(mappings.map(m => m.checkId)));

    // Fetch latest evaluations for these check IDs to get vulnerability data
    const latestDiagnostic = await prisma.diagnostic.findFirst({
      where: { userId: session.user.id, status: 'COMPLETED' },
      orderBy: { completedAt: 'desc' },
      include: {
        evaluations: {
          where: relatedCheckIds.length > 0 ? { checkId: { in: relatedCheckIds } } : undefined,
        },
      },
    });

    const relatedVulns = (latestDiagnostic?.evaluations || []).map(ev => ({
      checkId: ev.checkId,
      title: ev.checkId,
      result: ev.complianceStatus || 'not_assessed',
      severity: ev.adjustedSeverity || ev.originalSeverity,
    }));

    // Generate draft via AI
    const draft = await generateISMSDraft({
      controlCode: control.code,
      controlTitle: control.title,
      controlObjective: control.objective || '',
      controlRequirement: control.requirement || '',
      relatedVulns,
    });

    return NextResponse.json({ draft });
  } catch (error) {
    return NextResponse.json({
      message: '초안 생성 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}
