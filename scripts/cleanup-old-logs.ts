import { prisma } from '@/lib/prisma'

// 오래된 시스템 로그 정리 (90일 기준)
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

    return { success: true as const, deletedCount: count }
  } catch (error) {
    console.error('로그 정리 오류:', error)
    return { success: false as const, error: error instanceof Error ? error.message : 'Unknown error' }
  }
}