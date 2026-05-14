import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { renderToBuffer } from '@react-pdf/renderer';
import { AuditReportPDF } from '@/lib/pdf-generator';

export const dynamic = 'force-dynamic';

// GET /api/documents/[id]/pdf - 문서 PDF 다운로드
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 });
    }

    const { id } = await params;

    const document = await prisma.document.findUnique({
      where: { id },
      include: { user: true },
    });

    if (!document) {
      return NextResponse.json({ error: '문서를 찾을 수 없습니다' }, { status: 404 });
    }

    // 권한 확인: 본인 또는 관리자
    if (document.userId !== session.user.id && session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: '접근 권한이 없습니다' }, { status: 403 });
    }

    // 문서 내용 파싱
    const content = typeof document.content === 'string'
      ? JSON.parse(document.content)
      : document.content;

    const findings = content?.executiveSummary ? [] : [];

    // 보고서 연동용 fallback
    if (content?.executiveSummary) {
      const mappedFindings: any[] = [];
      if (content.gapAnalysis) {
        content.gapAnalysis.forEach((section: any) => {
          if (section.findings) {
            section.findings.forEach((f: any) => {
              mappedFindings.push({
                title: f.title || f.description || '제목 없음',
                severity: f.severity || 'MEDIUM',
                description: f.description || '',
                recommendation: f.recommendation || '',
                ismsControl: f.ismsControl || 'N/A',
                isoControl: f.isoControl || 'N/A',
              });
            });
          }
        });
      }

      const reportData = {
        reportId: document.id,
        userName: document.user?.name || '사용자',
        companyName: (document.user?.email || '').split('@')[1] || '개인',
        serverType: content.metadata?.scope || 'Unknown',
        uploadDate: document.createdAt.toISOString(),
        osVersion: 'N/A',
        totalVulnerabilities: mappedFindings.length,
        criticalCount: mappedFindings.filter((f: any) => f.severity === 'CRITICAL').length,
        highCount: mappedFindings.filter((f: any) => f.severity === 'HIGH').length,
        mediumCount: mappedFindings.filter((f: any) => f.severity === 'MEDIUM').length,
        lowCount: mappedFindings.filter((f: any) => f.severity === 'LOW').length,
        ismsCompliance: content.executiveSummary.complianceRate || 0,
        isoCompliance: Math.max(0, 100 - (
          (content.executiveSummary.critical || 0) * 8 +
          (content.executiveSummary.high || 0) * 4
        )),
        vulnerabilities: mappedFindings.map((f: any, idx: number) => ({
          id: `${idx + 1}`,
          title: f.title,
          severity: f.severity,
          description: f.description,
          recommendation: f.recommendation,
          ismsControl: f.ismsControl,
          isoControl: f.isoControl,
        })),
        aiAnalysis: content.executiveSummary?.topRecommendations?.join('\n') || undefined,
      };

      const pdfBuffer = await renderToBuffer(AuditReportPDF({ data: reportData }));
      const uint8Array = new Uint8Array(pdfBuffer);

      return new NextResponse(uint8Array, {
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `attachment; filename="ISMS_Compliance_${document.id}.pdf"`,
        },
      });
    }

    // 일반 문서 PDF
    const pdfBuffer = await renderToBuffer(
      AuditReportPDF({
        data: {
          reportId: document.id,
          userName: document.user?.name || '사용자',
          companyName: '',
          serverType: document.type,
          uploadDate: document.createdAt.toISOString(),
          osVersion: 'N/A',
          totalVulnerabilities: 0,
          criticalCount: 0,
          highCount: 0,
          mediumCount: 0,
          lowCount: 0,
          ismsCompliance: 100,
          isoCompliance: 100,
          vulnerabilities: [],
        },
      })
    );

    const uint8Array = new Uint8Array(pdfBuffer);

    return new NextResponse(uint8Array, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="Document_${document.id}.pdf"`,
      },
    });
  } catch (error) {
    console.error('문서 PDF 생성 오류:', error);
    return NextResponse.json({ error: 'PDF 생성 중 오류가 발생했습니다' }, { status: 500 });
  }
}