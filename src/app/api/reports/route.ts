// ============================================================
// 진단 보고서 제출 API
// 기능: 파일 업로드, 보안 분석 요청, 결과 저장
// ============================================================

import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { prisma } from '@/lib/prisma'
import analyzeContent from '@/lib/ai-analyzer'
import { auth } from '@/lib/auth'

// ... existing imports and constants ...

// MIME 타입별 허용 설정
const ALLOWED_CONTENT_TYPES: Record<string, string[]> = {
  'application/json': ['json'],
  'text/javascript': ['js', 'ts', 'jsx', 'tsx'],
  'text/x-c++': ['cpp', 'cxx', 'cc'],
  'text/x-java': ['java'],
  'text/plain': ['txt', 'md', 'yaml', 'yml', 'toml', 'ini', 'cfg', 'conf', 'env', 'dockerfile', 'makefile'],
}

// 최대 파일 크기 (10MB)
const MAX_FILE_SIZE = 10 * 1024 * 1024

export async function POST(request: NextRequest) {
  try {
    // 인증 체크 - 세션에서 사용자 정보 가져오기
    const session = await auth()

    if (!session || !session.user) {
      return NextResponse.json(
        { error: '인증이 필요합니다.' },
        { status: 401 }
      )
    }

    const userId = session.user.id as string


    const formData = await request.formData()
    const file = formData.get('file') as File | null
    
    if (!file) {
      return NextResponse.json(
        { error: '파일이 업로드되지 않았습니다.' },
        { status: 400 }
      )
    }

    // 파일 크기 검증
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: `파일 크기는 ${MAX_FILE_SIZE / 1024 / 1024}MB를 초과할 수 없습니다.` },
        { status: 413 }
      )
    }

    // 파일 확장자 추출
    const extension = file.name.split('.').pop()?.toLowerCase() || ''

    // MIME 타입 검증
    const allowedTypes = Object.entries(ALLOWED_CONTENT_TYPES).find(
      ([_, exts]) => exts.includes(extension)
    )?.[0]

    if (!allowedTypes && !file.type.startsWith('text/')) {
      return NextResponse.json(
        { error: '지원하지 않는 파일 형식입니다.' },
        { status: 400 }
      )
    }

    // 파일 읽기
    const fileContent = await file.arrayBuffer()
    const content = Buffer.from(fileContent).toString('utf-8')

    // SHA256 해시 생성 (중복 분석 방지)
    const checksum = crypto.createHash('sha256').update(Buffer.from(fileContent)).digest('hex')

    // 기존 분석 확인 (동일 파일 중복 방지)
    const existingReport = await prisma.auditReport.findFirst({
      where: { fileHash: checksum },
    })

    if (existingReport) {
      return NextResponse.json({
        success: true,
        reused: true,
        message: '동일한 파일의 기존 분석 결과를 반환합니다.',
        reportId: existingReport.id,
        summary: existingReport.summary,
        findings: existingReport.findings,
        score: existingReport.score,
      })
    }

    // AI 분석 시작 - 비동기로 처리
    const analysisPromise = analyzeContent(content, file.name)
    
    // 보고서 생성 (분석 중 상태)
    const report = await prisma.auditReport.create({
      data: {
        userId,
        title: file.name,
        status: 'ANALYZING',
        originalFilename: file.name,
        mimeType: file.type,
        fileHash: checksum,
      },
    })

    // 파일 업로드 정보 저장
    await prisma.fileUpload.create({
      data: {
        userId,
        reportId: report.id,
        originalName: file.name,
        storedName: `${report.id}-${file.name}`,
        mimeType: file.type,
        size: file.size,
        checksum,
      },
    })

    // 분석 결과 기다리기
    try {
      const analysisResult = await analysisPromise
      
      // 보고서 업데이트
      await prisma.auditReport.update({
        where: { id: report.id },
        data: {
          status: 'COMPLETED',
          summary: analysisResult.summary,
          findings: analysisResult.findings as any,
          riskLevel: analysisResult.riskLevel as any,
          score: analysisResult.score,
          recommendations: analysisResult.recommendations,
        },
      })

      return NextResponse.json({
        success: true,
        message: '분석이 완료되었습니다.',
        reportId: report.id,
        summary: analysisResult.summary,
        findings: analysisResult.findings,
        riskLevel: analysisResult.riskLevel,
        score: analysisResult.score,
        recommendations: analysisResult.recommendations,
      })
    } catch (analysisError) {
      // 분석 실패 시 상태 업데이트
      await prisma.auditReport.update({
        where: { id: report.id },
        data: { status: 'FAILED' as any },
      })

      return NextResponse.json(
        { error: 'AI 분석 중 오류가 발생했습니다.' },
        { status: 500 }
      )
    }
  } catch (error) {
    console.error('파일 제출 오류:', error)
    return NextResponse.json(
      { error: '파일 제출 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}

// 보고서 목록 조회 + 단건 조회 API
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const reportId = searchParams.get('id')

  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 })
    }

    // 단건 조회
    if (reportId) {
      const report = await prisma.auditReport.findUnique({
        where: { id: reportId },
        include: { uploads: true },
      })

      if (!report) {
        return NextResponse.json(
          { error: '보고서를 찾을 수 없습니다.' },
          { status: 404 }
        )
      }

      return NextResponse.json({
        success: true,
        report: {
          id: report.id,
          title: report.title,
          summary: report.summary,
          findings: report.findings,
          riskLevel: report.riskLevel,
          score: report.score,
          recommendations: report.recommendations,
          results: report.results,
          status: report.status,
          createdAt: report.createdAt,
        },
      })
    }

    // 목록 조회 (대시보드용 집계)
    const userReports = await prisma.auditReport.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: {
        id: true,
        title: true,
        fileName: true,
        status: true,
        riskLevel: true,
        vulnCount: true,
        highCount: true,
        mediumCount: true,
        lowCount: true,
        score: true,
        results: true,
        createdAt: true,
      },
    })

    const formatted = userReports.map(r => ({
      id: r.id,
      title: r.title || r.fileName || '보안 진단',
      status: r.status,
      riskLevel: r.riskLevel || 'MEDIUM',
      vulnCount: r.vulnCount || 0,
      highCount: r.highCount || 0,
      score: r.score || 50,
      createdAt: r.createdAt.toISOString(),
    }))

    return NextResponse.json({
      total: userReports.length,
      critical: userReports.reduce((s, r) => s + r.highCount, 0),
      medium: userReports.reduce((s, r) => s + r.mediumCount, 0),
      complianceScore: userReports.length > 0
        ? Math.round(userReports.reduce((s, r) => s + (r.score || 50), 0) / userReports.length)
        : 0,
      reports: formatted,
    })
  } catch (error) {
    console.error('보고서 조회 오류:', error)
    return NextResponse.json(
      { error: '보고서 조회 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}
