import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { VulnerabilityAction } from '@/types/dashboard';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증 필요' }, { status: 401 });
  }

  const userId = session.user.id;

  try {
    // Get recent scan uploads (last 7 days)
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    const recentScanUploads = await prisma.scanUpload.findMany({
      where: {
        userId,
        status: 'analyzed',
        createdAt: {
          gte: oneWeekAgo
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: 10,
    });

    // Use mock vulnerability data since relations were removed
    const mockVulnerabilities = [
      {
        id: 'vuln-001',
        cveId: 'CVE-2024-EXAMPLE',
        title: '예시 취약점',
        description: '데이터베이스 연결 중 오류가 발생했습니다.',
        impact: '시스템 점검 필요',
        recommendation: '시스템 관리자에게 문의하세요.',
        severity: 'medium' as const,
        effort: 'low' as const,
        estimatedTime: '10분',
      }
    ];

    // Format for frontend
    const actions: VulnerabilityAction[] = recentScanUploads.slice(0, 3).map(() => ({
      id: `mock-${Date.now()}`,
      cveId: 'CVE-2024-MOCK',
      title: '보안 취약점',
      description: '상세 설명이 준비 중입니다.',
      impact: '영향 분석 중',
      recommendation: '조치 방안을 검토 중입니다.',
      effort: 'medium' as const,
      estimatedTime: '1시간',
      assets: ['알 수 없는 자산'],
      severity: 'medium' as const
    }));

    return NextResponse.json({ actions });
  } catch (error) {
    console.error('Failed to fetch immediate actions:', error);
    // Return mock data in case of error to avoid breaking the UI
    return NextResponse.json({
      actions: [
        {
          id: 'mock-001',
          cveId: 'CVE-2024-EXAMPLE',
          title: '예시 취약점',
          description: '데이터베이스 연결 중 오류가 발생했습니다. 실제 데이터는 시스템 복구 후 표시됩니다.',
          impact: '시스템 점검 필요',
          recommendation: '시스템 관리자에게 문의하세요.',
          effort: 'low',
          estimatedTime: '10분',
          assets: ['시스템 점검 중'],
          severity: 'medium'
        }
      ]
    });
  }
}