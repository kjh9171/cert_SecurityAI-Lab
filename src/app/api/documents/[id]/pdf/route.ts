import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { renderToBuffer } from '@react-pdf/renderer';
import { AuditReportPDF, OpStatementPDF } from '@/lib/pdf-generator';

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

    // 운영명세서(OP_STATEMENT) 전용 PDF
    if (document.type === 'OP_STATEMENT' && content?.domains) {
      const exec = content.executiveSummary || {};
      const meta = content.metadata || {};

      const opData = {
        title: content.title || '운영명세서',
        companyName: meta.companyName || (document.user?.email || '').split('@')[1] || '개인',
        documentVersion: meta.documentVersion || '1.0',
        reviewer: meta.reviewer || '정보보호 최고책임자(CISO)',
        auditDate: meta.auditDate || document.createdAt.toISOString(),
        scope: meta.scope || document.type,
        overallStatus: exec.overallStatus || '보통',
        implementationRate: exec.implementationRate || 0,
        totalControls: exec.totalControls || 0,
        compliantControls: exec.compliantControls || 0,
        domains: (content.domains || []).map((d: any) => ({
          domainName: d.domainName || '',
          implementationRate: d.implementationRate || 0,
          status: d.status || '보통',
          totalControls: d.totalControls || 0,
          controls: (d.controls || []).map((c: any) => ({
            name: c.name || '',
            standard: c.standard || '',
            status: c.status || '수립',
            evidence: c.evidence || '',
            responsiblePerson: c.responsiblePerson || '',
            findings: (c.findings || []).map((f: any) => ({
              title: f.title || '', severity: f.severity || 'MEDIUM',
            })),
          })),
        })),
      };

      const pdfBuffer = await renderToBuffer(OpStatementPDF({ data: opData }));
      const uint8Array = new Uint8Array(pdfBuffer);
      return new NextResponse(uint8Array, {
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `attachment; filename="OP_Statement_${document.id}.pdf"`,
        },
      });
    }

    const findings = content?.executiveSummary ? [] : [];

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