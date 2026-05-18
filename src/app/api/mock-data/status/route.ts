import { getMockDataStatus } from '@/data/mock-data';

/**
 * GET /api/mock-data/status
 * Mock 데이터 현황 조회 (관리자용)
 */
export async function GET() {
  try {
    const status = getMockDataStatus();
    
    return Response.json({
      status: 'MOCK_DATA',
      timestamp: new Date().toISOString(),
      ...status,
    });
  } catch (error) {
    console.error('Failed to fetch mock data status:', error);
    return Response.json(
      { error: 'Mock 데이터 상태 조회 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
