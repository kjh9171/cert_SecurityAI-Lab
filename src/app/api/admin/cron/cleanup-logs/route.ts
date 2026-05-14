// ============================================================
// 시스템 로그 자동 정리 Cron Job
// 90일 이상 된 SystemLog 자동 삭제
// Vercel Cron Job: 매일 03:00 UTC 실행
// ============================================================

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// Vercel Cron Job 트리거
// export const config = { api: { bodyParser: false } };

export async function handler(req: NextRequest) {
  // Vercel Cron 헤더 검증 (선택사항)
  const cronSecret = req.headers.get('x-cron-secret')
  if (cronSecret !== process.env.CRON_SECRET) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    )
  }

  try {
    // 90일 전 날짜 계산
    const ninetyDaysAgo = new Date()
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90)

    // 오래된 시스템 로그 삭제
    const { count } = await prisma.systemLog.deleteMany({
      where: {
        createdAt: {
          lt: ninetyDaysAgo,
        },
      },
    })

    console.log(`[Cron] 시스템 로그 정리 완료: ${count}건 삭제 (기준일: ${ninetyDaysAgo.toISOString()})`)

    return NextResponse.json({
      success: true,
      message: `시스템 로그 ${count}건이 자동 삭제되었습니다.`,
      deletedCount: count,
      deletedBefore: ninetyDaysAgo.toISOString(),
    })
  } catch (error) {
    console.error('[Cron] 시스템 로그 정리 오류:', error)
    return NextResponse.json(
      { error: '시스템 로그 정리 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}

// 수동 호출용 (관리자 API에서 트리거 가능)
export async function cleanupOldLogs() {
  try {
    const ninetyDaysAgo = new Date()
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90)

    const { count } = await prisma.systemLog.deleteMany({
      where: {
        createdAt: {
          lt: ninetyDaysAgo,
        },
      },
    })

    return { success: true, deletedCount: count }
  } catch (error) {
    console.error('로그 정리 오류:', error)
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
  }
}