import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { extractOSInfo } from '@/lib/cve-analyzer';
import * as fs from 'fs';
import * as path from 'path';

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  const { id } = params;

  try {
    const diagnostic = await prisma.diagnostic.findUnique({
      where: { id, userId: session.user.id },
    });
    if (!diagnostic) {
      return NextResponse.json({ message: '진단을 찾을 수 없습니다.' }, { status: 404 });
    }

    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    if (!file) {
      return NextResponse.json({ message: '파일이 필요합니다.' }, { status: 400 });
    }

    // Validate file type
    if (!file.name.endsWith('.json') && !file.name.endsWith('.txt') && !file.name.endsWith('.log')) {
      return NextResponse.json({ message: 'JSON, TXT, LOG 파일만 업로드 가능합니다.' }, { status: 415 });
    }

    // Read file content
    const fileContent = await file.text();

    // Save file locally
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'results', session.user.id, id);
    fs.mkdirSync(uploadDir, { recursive: true });
    const filePath = path.join(uploadDir, file.name);
    fs.writeFileSync(filePath, fileContent);

    // Extract OS info from file content
    const osInfo = extractOSInfo(fileContent);

    // Try to parse JSON to extract vulnerabilities
    let vulnerabilities: Array<Record<string, unknown>> = [];
    let vulnCount = 0;
    let criticalCount = 0;
    const highCount = 0;
    let mediumCount = 0;
    let lowCount = 0;

    // Extract hostname from file content for diagnostic record
    let hostname = '';
    const hnMatch = fileContent.match(/hostname[\s:]+([^\s]+)/i) ||
                    fileContent.match(/호스트명[\s:]+(.+)/);
    if (hnMatch) hostname = hnMatch[1].trim();

    try {
      const parsed = JSON.parse(fileContent);
      const checks = parsed.checks || parsed.findings || [];
      if (Array.isArray(checks)) {
        vulnerabilities = checks.map((c: Record<string, unknown>) => ({
          id: c.id || c.check_id || '',
          title: c.title || c.name || '',
          category: c.category || '',
          description: c.description || c.evidence || '',
          result: c.result || c.status || 'WARNING',
          severity: c.severity || 'MEDIUM',
          current_value: c.current_value || '',
          expected_value: c.expected_value || '',
          evidence: c.evidence || '',
          recommendation: c.recommendation || '',
          isms_p_mapping: c.isms_p_mapping || c.isms_controls || [],
        }));
        vulnCount = vulnerabilities.length;

        for (const v of vulnerabilities) {
          const sev = (v.severity as string)?.toUpperCase() || 'MEDIUM';
          if (sev === 'CRITICAL' || sev === 'HIGH') criticalCount++;
          else if (sev === 'MEDIUM') mediumCount++;
          else lowCount++;
        }
      }
    } catch {
      // If not valid JSON, treat file content as raw text
      vulnerabilities = [];
    }

    // Update diagnostic record with osInfo and hostname
    const updateData: Record<string, unknown> = {
      status: 'COMPLETED',
      vulnerabilities: JSON.stringify(vulnerabilities),
      osInfo: JSON.stringify(osInfo),
      completedAt: new Date(),
    };
    if (hostname) updateData.hostname = hostname;

    await prisma.diagnostic.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({
      success: true,
      diagnosticId: id,
      vulnCount,
      critical: criticalCount,
      high: highCount,
      medium: mediumCount,
      low: lowCount,
      osInfo,
      message: `${file.name} 업로드 완료 (${vulnCount}개 취약점 발견)`,
    });
  } catch (error) {
    console.error('[Diagnostic Upload Error]', error);
    return NextResponse.json({
      message: '업로드 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}
