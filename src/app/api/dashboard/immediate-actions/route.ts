import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { VulnerabilityAction } from '@/types/dashboard';

export async function GET() {
  const session = await getServerSession(authOptions);
  
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  try {
    const userId = session.user.id;

    // Check if user has any scan history
    const scanCount = await prisma.scanUpload.count({ where: { userId } });

    const allActions: VulnerabilityAction[] = [];

    if (scanCount === 0) {
      // No scans yet - show onboarding action
      const assets = await prisma.asset.findMany({
        where: { userId, status: 'active' },
        select: { id: true, name: true },
      });

      allActions.push({
        id: 'action-onboard-1',
        title: '첫 번째 자산 진단 시작',
        description: '자산에 진단 스크립트를 다운로드하고 실행한 후 결과를 업로드해주세요.',
        severity: 'medium' as const,
        assets: [],
        cveId: undefined,
        isOnboarding: true,
      });
    } else {
      // Has scans - check for actual critical/high issues (all vulnerabilities)
      const criticalCount = await prisma.vulnerability.count({
        where: { severity: 'critical' },
      });

      if (criticalCount > 0) {
        allActions.push({
          id: `action-critical-${Date.now()}`,
          title: `${criticalCount}개의 심각한 취약점 발견`,
          description: '즉시 조치할 심각한 보안 취약점이 발견되었습니다. 우선순위로 처리해주세요.',
          severity: 'critical' as const,
          assets: [],
          cveId: undefined,
        });
      }

      const highCount = await prisma.vulnerability.count({
        where: { severity: 'high' },
      });

      if (highCount > 0) {
        allActions.push({
          id: `action-high-${Date.now()}`,
          title: `${highCount}개의 높은 우선순위 취약점 발견`,
          description: '높은 위험도의 취약점이 발견되었습니다. 조만간 조치해주세요.',
          severity: 'high' as const,
          assets: [],
          cveId: undefined,
        });
      }
    }

    return NextResponse.json({ actions: allActions });
  } catch (error) {
    console.error('[Immediate Actions API Error]', error);
    // Return empty array on error instead of crashing
    return NextResponse.json({ actions: [] }, { status: 500 });
  }
}
