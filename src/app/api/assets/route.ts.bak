import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await auth();
    if (!session || !session.user) {
      return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 });
    }

    const diagnoses = await prisma.serverDiagnosis.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
      distinct: ['hostname'],
      take: 50,
    });

    const assets = diagnoses.map(d => ({
      id: d.id,
      name: d.hostname,
      type: d.os?.toLowerCase().includes('windows') ? 'windows' : d.os?.toLowerCase().includes('centos') || d.os?.toLowerCase().includes('ubuntu') || d.os?.toLowerCase().includes('linux') ? 'linux' : 'linux',
      os: d.os || 'Unknown',
      ip: d.ipAddress || '',
      lastScan: d.diagnosisDate || d.createdAt.toISOString().split('T')[0],
      score: d.score,
      status: d.score > 0 ? 'done' : 'done',
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
    }));

    return NextResponse.json({ assets });
  } catch (error) {
    console.error('자산 조회 오류:', error);
    return NextResponse.json(
      { error: '자산 조회 실패' },
      { status: 500 }
    );
  }
}
