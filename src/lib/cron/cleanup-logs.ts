// ============================================================
// 시스템 로그 자동 정리 Cron Job
// 90일 이상 된 SystemLog 자동 삭제
// Vercel Cron Job 또는 서버리스 스케줄러로 실행
// ============================================================

import { prisma } from '@/lib/prisma'

// Cron 트리거 함수 (Vercel Cron Job 또는 수동 호출)
// export const config = { api: { bodyParser: false } };

export async function handler() {
  try {
    // 90일 전 날짜 계산
    const ninetyDaysAgo = new Date()
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90)

    // 오래된 로그 삭제
    const { count } = await prisma.systemLog.deleteMany({
      where: {
        createdAt: {
          lt: ninetyDaysAgo,
        },
      },
    })

    console.log(`[Cron] 시스템 로그 정리 완료: ${count}건 삭제`)

    return {
      success: true,
      message: `시스템 로그 ${count}건이 자동 삭제되었습니다.`,
      deletedCount: count,
    }
  } catch (error) {
    console.error('[Cron] 시스템 로그 정리 오류:', error)
    return {
      success: false,
      message: '시스템 로그 정리 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}