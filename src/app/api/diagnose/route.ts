import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { sendDiagnosisCompleteNotification } from '@/lib/telegram-notify';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { randomUUID } from 'crypto';

// 파서 import
import { parseUnixResults } from '@/lib/parser/unix-parser';
import { parseWindowsResults } from '@/lib/parser/windows-parser';
import { parseNetworkConfig } from '@/lib/parser/network-parser';
import { parseSecurityConfig } from '@/lib/parser/security-parser';
import { parseCloudConfig } from '@/lib/parser/cloud-parser';
import { scanForZeroDayVulnerabilities, getDefaultZeroDayConfig } from '@/lib/parser/zero-day-scanner';
import { generateComprehensiveReport, VulnerabilityDetail } from '@/lib/report-generator';

const UPLOAD_DIR = join(process.cwd(), 'uploads');

// 자산 유형별 허용 확장자
const ASSET_EXTENSIONS: Record<string, string[]> = {
'SERVER_UNIX': ['.txt', '.log', '.sh', '.result'],
   'SERVER_WINDOWS': ['.txt', '.log', '.csv', '.result'],
   'WORKSTATION': ['.txt', '.log', '.csv', '.result'],
  'NETWORK_DEVICE': ['.txt', '.conf', '.cfg'],
  'SECURITY_DEVICE': ['.txt', '.conf'],
  'CLOUD_AWS': ['.json', '.tf', '.txt'],
  'CLOUD_AZURE': ['.json', '.tf', '.txt'],
  'CLOUD_GCP': ['.json', '.tf', '.txt'],
};

export async function POST(request: Request) {
  const startTime = Date.now();
  
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    });

    if (!user) return NextResponse.json({ error: '사용자 없음' }, { status: 404 });

    // FREE 플랜 월 1회 제한
    if (user.planType === 'FREE') {
      const thisMonth = new Date();
      thisMonth.setDate(1);
      const count = await prisma.auditReport.count({
        where: { 
          userId: user.id, 
          createdAt: { gte: thisMonth } 
        },
      });
      if (count >= 1) {
        return NextResponse.json({ error: 'FREE 플랜은 월 1회만 진단 가능합니다' }, { status: 403 });
      }
    }

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const assetType = formData.get('assetType') as string || 'SERVER_UNIX';
    const osType = formData.get('osType') as string || 'LINUX';
    const zeroDayEnabled = formData.get('zeroDayEnabled') === 'true';
    
    if (!file) {
      return NextResponse.json({ error: '파일 없음' }, { status: 400 });
    }

    // 자산 유형별 확장자 검증
    const allowedExts = ASSET_EXTENSIONS[assetType] || ['.txt', '.log'];
    const ext = '.' + file.name.split('.').pop()?.toLowerCase();
    
    if (!allowedExts.includes(ext)) {
      return NextResponse.json({ 
        error: `허용되지 않는 파일 형식입니다. ${assetType} 유형의 허용 확장자: ${allowedExts.join(', ')}` 
      }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const maxSize = 20 * 1024 * 1024;
    if (buffer.length > maxSize) {
      return NextResponse.json({ error: '파일 크기 초과 (최대 20MB)' }, { status: 400 });
    }

    // 파일 저장
    await mkdir(UPLOAD_DIR, { recursive: true });
    const filename = `${randomUUID()}${ext}`;
    const filepath = join(UPLOAD_DIR, filename);
    await writeFile(filepath, buffer);

    const content = buffer.toString('utf-8');
    const scanDuration = `${Date.now() - startTime}ms`;
    
    // 자산 유형별 전문 파서 실행
    let scanResult: any;
    let zeroDayFindings: VulnerabilityDetail[] = [];
    let totalChecks = 0;

    switch (assetType) {
      case 'SERVER_UNIX':
        scanResult = parseUnixResults(content, osType);
        totalChecks = scanResult.totalChecks;
        break;
        
      case 'SERVER_WINDOWS':
      case 'WORKSTATION':
        scanResult = parseWindowsResults(content, osType);
        totalChecks = scanResult.totalChecks;
        break;
        
      case 'NETWORK_DEVICE':
        scanResult = parseNetworkConfig(content, osType);
        totalChecks = scanResult.totalChecks;
        break;
        
      case 'SECURITY_DEVICE':
        scanResult = parseSecurityConfig(content, osType);
        totalChecks = scanResult.totalChecks;
        break;
        
      case 'CLOUD_AWS':
      case 'CLOUD_AZURE':
      case 'CLOUD_GCP':
        scanResult = parseCloudConfig(content, assetType);
        totalChecks = scanResult.totalChecks;
        break;
        
      default:
        scanResult = parseUnixResults(content, osType);
        totalChecks = scanResult.totalChecks;
    }

    // 제로daya 취약점 탐지
    if (zeroDayEnabled) {
      const config = getDefaultZeroDayConfig();
      const { vulnerabilities, iocFindings } = scanForZeroDayVulnerabilities(content, osType, config);
      
      // 제로daya 취약점을 VulnerabilityDetail 형식으로 변환
      zeroDayFindings = [...vulnerabilities, ...iocFindings].map(z => ({
        id: z.cveId || `ZERODAY-${z.cveId}`,
        category: '제로데이',
        subCategory: '취약점',
        severity: z.severity,
        title: z.title,
        description: z.description,
        impact: z.description,
        evidence: z.cveId || 'IOC Pattern Match',
        affectedComponent: osType,
        remediation: {
          priority: z.severity === 'CRITICAL' ? 'P1' : 'P2',
          action: z.remediation,
          steps: ['즉각적인 보안 이벤트 분석 필요'],
          estimatedTime: '즉시',
          references: [z.cveId || 'IOC Detection'],
        },
        complianceMapping: {
          ismsP: [],
          iso27001: [],
        },
        cveId: z.cveId,
        cvssScore: z.cvssScore,
        cvssVector: `CVSS:3.1/${z.severity === 'CRITICAL' ? 'AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H' : z.severity === 'HIGH' ? 'AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N' : 'AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:L'}`,
        falsePositiveRisk: 'LOW',
      }));
    }

    // 종합 보고서 생성
    const vulnerabilities = scanResult.findings || [];
    const comprehensiveReport = generateComprehensiveReport(
      assetType,
      osType,
      vulnerabilities,
      zeroDayFindings,
      totalChecks,
      scanDuration
    );

    // 결과 DB 저장
    const report = await prisma.auditReport.create({
      data: {
        userId: user.id,
        fileName: file.name,
        filePath: filename,
        assetType: assetType as any,
        osType: osType as any,
        status: 'COMPLETED',
        totalChecks: comprehensiveReport.metadata.totalChecks,
        vulnCount: comprehensiveReport.executiveSummary.totalVulns,
        highCount: comprehensiveReport.executiveSummary.critical + comprehensiveReport.executiveSummary.high,
        mediumCount: comprehensiveReport.executiveSummary.medium,
        lowCount: comprehensiveReport.executiveSummary.low,
        zeroDayEnabled: zeroDayEnabled,
        zeroDayVulns: zeroDayFindings.length > 0 ? JSON.parse(JSON.stringify(zeroDayFindings)) : undefined,
        results: JSON.parse(JSON.stringify(comprehensiveReport)),
      },
    });

    // 텔레그램 알림
    sendDiagnosisCompleteNotification(user.email, report.id, comprehensiveReport.executiveSummary.totalVulns, {
      critical: comprehensiveReport.executiveSummary.critical,
      high: comprehensiveReport.executiveSummary.high,
      medium: comprehensiveReport.executiveSummary.medium,
      low: comprehensiveReport.executiveSummary.low,
    }).catch(err => console.error('텔레그램 알림 실패:', err));

    return NextResponse.json({
      success: true,
      reportId: report.id,
      report: comprehensiveReport,
    });
  } catch (error) {
    console.error('Diagnosis failed:', error);
    return NextResponse.json({ error: '진단 실패' }, { status: 500 });
  }
}