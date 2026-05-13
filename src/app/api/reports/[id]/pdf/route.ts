// ============================================================
// PDF 보고서 다운로드 API
// 기능: 진단 결과 PDF 생성 및 다운로드
// ============================================================

import { NextRequest, NextResponse } from 'next/server'
import { renderToBuffer } from '@react-pdf/renderer'
import { prisma } from '@/lib/prisma'
import { auth } from '@/lib/auth'
import { AuditReportPDF } from '@/lib/pdf-generator'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session || !session.user) {
      return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 })
    }

    const { id: reportId } = await params

    const report = await prisma.auditReport.findUnique({
      where: { id: reportId },
      include: { user: true },
    })

    if (!report) {
      return NextResponse.json({ error: '보고서를 찾을 수 없습니다.' }, { status: 404 })
    }

    if (report.userId !== session.user.id && session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: '접근 권한이 없습니다.' }, { status: 403 })
    }

    const findings = report.findings as Array<{
      title: string
      severity: string
      description: string
      recommendation: string
      ismsControl: string
      isoControl: string
    }> || []

    const criticalCount = findings.filter(f => f.severity === 'CRITICAL').length
    const highCount = findings.filter(f => f.severity === 'HIGH').length
    const mediumCount = findings.filter(f => f.severity === 'MEDIUM').length
    const lowCount = findings.filter(f => f.severity === 'LOW').length

    const reportData = {
      reportId: report.id,
      userName: report.user?.name || report.user?.email || '사용자',
      companyName: report.user?.email?.split('@')[1] || '개인',
      serverType: report.originalFilename?.includes('unix') ? 'Unix/Linux' : 'Unknown',
      uploadDate: report.createdAt.toISOString(),
      osVersion: report.mimeType || 'Unknown',
      totalVulnerabilities: findings.length,
      criticalCount,
      highCount,
      mediumCount,
      lowCount,
      ismsCompliance: Math.max(0, 100 - (criticalCount * 10 + highCount * 5)),
      isoCompliance: Math.max(0, 100 - (criticalCount * 8 + highCount * 4)),
      vulnerabilities: findings.map((f, idx) => ({
        id: `${idx + 1}`,
        title: f.title,
        severity: f.severity as 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW',
        description: f.description,
        recommendation: f.recommendation,
        ismsControl: f.ismsControl || 'N/A',
        isoControl: f.isoControl || 'N/A',
      })),
      aiAnalysis: report.summary || undefined,
    }

    const pdfBuffer = await renderToBuffer(AuditReportPDF({ data: reportData }))
    const uint8Array = new Uint8Array(pdfBuffer)

    return new NextResponse(uint8Array, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="CERTLAB_AI_Report_${reportId}.pdf"`,
      },
    })
  } catch (error) {
    console.error('PDF 생성 오류:', error)
    return NextResponse.json({ error: 'PDF 생성 중 오류가 발생했습니다.' }, { status: 500 })
  }
}