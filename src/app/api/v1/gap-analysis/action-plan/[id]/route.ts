import { NextRequest } from 'next/server';

export async function DELETE(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const reportId = url.searchParams.get('reportId');
    const idParam = url.pathname.split('/').pop();

    if (!reportId || !idParam) {
      return Response.json(
        { success: false, error: 'Invalid request' },
        { status: 400 }
      );
    }

    // Mock data storage - actual service would use Database
    const storedData: Record<string, any> = JSON.parse(
      process.env.STORED_DATA || '{}'
    );

    if (!storedData[reportId]) {
      return Response.json({ success: false, error: 'Report not found' }, { status: 404 });
    }

    // Remove action plan by id
    const updatedPlan = storedData[reportId].actionPlans.filter(
      (ap: any) => ap.id !== idParam
    );

    storedData[reportId].actionPlans = updatedPlan;
    process.env.STORED_DATA = JSON.stringify(storedData);

    return Response.json({
      success: true,
      message: '개선 계획 삭제 완료',
    });
  } catch (error) {
    console.error('Action plan DELETE error:', error);
    return Response.json(
      { success: false, error: '삭제 중 오류 발생' },
      { status: 500 }
    );
  }
}
