import { deleteMockData } from '@/data/mock-data';

/**
 * DELETE /api/mock-data/delete
 * 관리자용: Mock 데이터 전체 삭제
 * 
 * 사용 방법:
 *   fetch('/api/mock-data/delete', { method: 'DELETE' })
 */
export async function DELETE(request: Request) {
  // 관리자 역할 확인 (간단한 구현 - 실제 환경에서는 인증 필요)
  const authHeader = request.headers.get('Authorization');
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return Response.json(
      { error: '인증이 필요합니다. 관리자만 Mock 데이터를 삭제할 수 있습니다.' },
      { status: 401 }
    );
  }

  try {
    // Mock 데이터 삭제
    deleteMockData();
    
    return Response.json({
      success: true,
      message: '모든 Mock 데이터가 삭제되었습니다.',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Failed to delete mock data:', error);
    return Response.json(
      { error: 'Mock 데이터 삭제 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
