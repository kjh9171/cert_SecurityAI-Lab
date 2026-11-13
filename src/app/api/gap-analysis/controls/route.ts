import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { meetsPlan } from '@/lib/plan-guard';
import prisma from '@/lib/prisma';

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  if (!meetsPlan(session.user.plan, 'PRO')) {
    return NextResponse.json({ message: '이 기능은 Pro 이상 플랜에서 이용 가능합니다.', upgrade: true }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const domain = searchParams.get('domain');
    const area = searchParams.get('area');
    const status = searchParams.get('status');
    const specId = searchParams.get('specId');

    // If specId is provided, return the specific ISMSSpec with its gap data
    if (specId) {
      const spec = await prisma.iSMSSpec.findUnique({
        where: { id: specId },
        select: {
          id: true,
          controlId: true,
          gapStatus: true,
          gapScore: true,
          relatedVulns: true,
          status: true,
          lastGapSync: true,
          control: { select: { title: true, domain: true, area: true, code: true } },
        },
      });

      if (!spec) {
        return NextResponse.json({ message: 'ISMS Spec을 찾을 수 없습니다.' }, { status: 404 });
      }

      const relatedVulns = spec.relatedVulns
        ? safeJsonParse(spec.relatedVulns)
        : [];

      return NextResponse.json({
        spec,
        relatedVulns,
        gapStatus: spec.gapStatus,
        gapScore: spec.gapScore,
      });
    }

    // General ISMS control listing
    const where: Record<string, string> = {};
    if (domain) where.domain = domain;
    if (area) where.area = area;

    const controls = await prisma.iSMSControl.findMany({
      where,
      orderBy: { order: 'asc' },
    });

    return NextResponse.json({ controls, total: controls.length });
  } catch (error) {
    console.error('[Gap Analysis Controls Error]', error);
    return NextResponse.json({ message: '서버 오류' }, { status: 500 });
  }
}

function safeJsonParse(str: string): unknown[] {
  try { return JSON.parse(str); } catch { return []; }
}
