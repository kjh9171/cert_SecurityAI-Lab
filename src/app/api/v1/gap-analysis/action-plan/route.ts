import { NextRequest } from 'next/server';

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const reportId = url.searchParams.get('reportId');

    if (!reportId) {
      return Response.json(
        { success: false, error: 'reportId parameter is required' },
        { status: 400 }
      );
    }

    // Mock data storage - 실제 서비스에서는 Database 에 저장
    const storedData: Record<string, any> = JSON.parse(
      process.env.STORED_DATA || '{}'
    );

    if (!storedData[reportId]) {
      return Response.json({ success: false, error: 'Report not found' }, { status: 404 });
    }

    const report = storedData[reportId];

    // Generate action plans based on gaps
    const gaps = report.gaps || [];
    const actionPlans = gaps.map((gap: any) => ({
      id: `action-${Math.random().toString(36).substr(2, 9)}`,
      gapItemId: gap.id,
      actionDescription: gap.nonCompliantReason || '개선 조치 필요',
      assignedPerson: '보안관리자 (초기)',
      deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days from now
      status: gap.nonCompliantReason ? 'pending' : 'in-progress',
    }));

    return Response.json({
      success: true,
      actionPlans,
    });
  } catch (error) {
    console.error('Action plans GET error:', error);
    return Response.json(
      { success: false, error: '서버 오류' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const reportId = url.searchParams.get('reportId');

    if (!reportId) {
      return Response.json(
        { success: false, error: 'reportId parameter is required' },
        { status: 400 }
      );
    }

    const body = await req.json();
    const item = body;

    // Mock data storage - actual service would use Database
    const storedData: Record<string, any> = JSON.parse(
      process.env.STORED_DATA || '{}'
    );

    if (!storedData[reportId]) {
      return Response.json({ success: false, error: 'Report not found' }, { status: 404 });
    }

    // Update action plan in stored data
    const existingIndex = storedData[reportId].actionPlans.findIndex(
      (ap: any) => ap.id === item.id
    );

    if (existingIndex >= 0) {
      storedData[reportId].actionPlans[existingIndex] = item;
    } else {
      // If not found, add as new
      storedData[reportId].actionPlans = [
        ...(storedData[reportId].actionPlans || []),
        item,
      ];
    }

    process.env.STORED_DATA = JSON.stringify(storedData);

    return Response.json({
      success: true,
      message: '개선 계획 업데이트 완료',
    });
  } catch (error) {
    console.error('Action plan PATCH error:', error);
    return Response.json(
      { success: false, error: '업데이트 중 오류 발생' },
      { status: 500 }
    );
  }
}
