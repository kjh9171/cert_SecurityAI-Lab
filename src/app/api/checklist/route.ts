import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

type ChecklistStep = {
  id: string;
  stepIndex: number;
  description: string;
  completed: boolean;
};

type ChecklistGroup = {
  vulnerabilityId: string;
  title: string;
  severity: string;
  steps: ChecklistStep[];
};

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    // 인증 사용자 기준으로 조회하되, 공개 접근 시에도 빈 실데이터 반환(목업 제거)
    const userId = session?.user?.id;

    const rows = await prisma.checklist.findMany({
      orderBy: [{ vulnerabilityId: 'asc' }, { stepIndex: 'asc' }],
    });

    if (rows.length === 0) {
      return NextResponse.json({ checklists: [] as ChecklistGroup[] });
    }

    const vulnIds = Array.from(new Set(rows.map((r) => r.vulnerabilityId)));
    let vulnerabilities: { id: string; title: string; severity: string }[] = [];
    if (userId) {
      const userScanUploads = await prisma.scanUpload.findMany({
        where: { userId },
        select: { id: true },
      });
      const scanUploadIds = userScanUploads.map((s) => s.id);
      vulnerabilities = scanUploadIds.length
        ? await prisma.vulnerability.findMany({
            where: { id: { in: vulnIds }, scanUploadId: { in: scanUploadIds } },
            select: { id: true, title: true, severity: true },
          })
        : [];
    } else {
      vulnerabilities = await prisma.vulnerability.findMany({
        where: { id: { in: vulnIds } },
        select: { id: true, title: true, severity: true },
      });
    }

    const vulnMap = new Map(vulnerabilities.map((v) => [v.id, v]));

    const grouped = new Map<string, ChecklistGroup>();
    for (const row of rows) {
      const vuln = vulnMap.get(row.vulnerabilityId);
      // 사용자 세션이 있는 경우 본인 스캔의 취약점 체크리스트만 노출
      if (userId && !vuln) continue;

      if (!grouped.has(row.vulnerabilityId)) {
        grouped.set(row.vulnerabilityId, {
          vulnerabilityId: row.vulnerabilityId,
          title: vuln?.title || `취약점 조치 체크리스트 (${row.vulnerabilityId})`,
          severity: (vuln?.severity || 'medium').toLowerCase(),
          steps: [],
        });
      }
      grouped.get(row.vulnerabilityId)!.steps.push({
        id: row.id,
        stepIndex: row.stepIndex,
        description: row.description,
        completed: row.completed,
      });
    }

    return NextResponse.json({ checklists: Array.from(grouped.values()) });
  } catch {
    return NextResponse.json(
      { message: '체크리스트 조회 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
