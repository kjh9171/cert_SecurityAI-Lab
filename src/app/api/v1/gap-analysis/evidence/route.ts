import { NextRequest } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { reportId, gapItemIds, evidenceFiles } = body;

    // Mock data storage - 실제 서비스에서는 Database 에 저장
    const storedData: Record<string, any> = JSON.parse(
      process.env.STORED_DATA || '{}'
    );

    if (!storedData[reportId]) {
      // Report not found - create mock data
      storedData[reportId] = {
        reportId,
        controlItems: [],
        gaps: [],
        evidence: [],
        createdAt: new Date().toISOString(),
      };
    }

    const updatedReport = storedData[reportId];

    // Store evidence files
    updatedReport.evidence = [
      ...(updatedReport.evidence || []),
      ...evidenceFiles.map((file: string) => ({
        fileName: file,
        uploadedAt: new Date().toISOString(),
        gapItemIds: gapItemIds || [],
      })),
    ];

    // Update stored data
    process.env.STORED_DATA = JSON.stringify(storedData);

    return Response.json({
      success: true,
      message: '증적자료 업로드 완료',
      evidenceCount: updatedReport.evidence.length,
    });
  } catch (error) {
    console.error('Evidence upload error:', error);
    return Response.json(
      { success: false, error: '업로드 중 오류 발생' },
      { status: 500 }
    );
  }
}
