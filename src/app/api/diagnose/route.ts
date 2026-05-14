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

const UPLOAD_DIR = join('/tmp', 'uploads');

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

     // Zero-day scanning is only allowed for PREMIUM users
     if (zeroDayEnabled && user.planType !== 'PREMIUM') {
       return NextResponse.json({ error: 'Zero-day scanning is only available for PREMIUM plans' }, { status: 403 });
     }
    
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
      
      // 제로데이 취약점을 VulnerabilityDetail 형식으로 변환
      zeroDayFindings = [...vulnerabilities, ...iocFindings].map(z => {
        // IOC(패턴 기반) 탐지: 매칭된 로그 라인을 근거로 제시
        const isIoc = !!z.iocPattern;
        const cveUrl = z.cveId?.startsWith('CVE-') ? `https://nvd.nist.gov/vuln/detail/${z.cveId}` : undefined;
        
        let evidenceText = '';
        if (isIoc && z.matchedContent) {
          evidenceText = `[탐지 패턴] ${z.iocPattern}\n[매칭된 로그]\n${z.matchedContent}`;
        } else if (cveUrl) {
          evidenceText = `CVE 참조: ${cveUrl}${z.remediationGuide ? '\n[권고] ' + z.remediationGuide : ''}`;
        } else {
          evidenceText = z.cveId || '알려진 제로데이 취약점 패턴';
        }

        return {
          id: z.cveId || `ZERODAY-${z.cveId}`,
          category: '제로데이',
          subCategory: isIoc ? 'IOC 패턴 탐지' : 'CVE 매칭',
          severity: z.severity,
          title: z.title,
          description: z.description,
          impact: isIoc
            ? '실제 로그에서 악성 행위 패턴이 탐지되어 즉각적인 분석이 필요합니다.'
            : '알려진 CVE 취약점으로, 공격에 악용될 경우 심각한 보안 위협이 될 수 있습니다.',
          evidence: evidenceText,
          affectedComponent: osType,
          remediation: {
            priority: z.severity === 'CRITICAL' ? 'P1' : 'P2',
            action: z.remediation,
            steps: isIoc
              ? [
                  '탐지된 로그 라인을 즉시 분석하세요.',
                  '해당 프로세스/사용자의 행위 이력을 추적하세요.',
                  '동일한 IOC 패턴이 다른 시스템에서도 발견되는지 확인하세요.',
                  '필요 시 해당 호스트를 네트워크에서 격리하세요.',
                ]
              : [
                  `해당 ${z.affectedProduct} 제품의 보안 패치를 즉시 적용하세요.`,
                  '패치 적용 전 우회 조치(workaround)가 있다면 먼저 적용하세요.',
                  '취약점 스캐너로 동일 취약점이 다른 시스템에 있는지 확인하세요.',
                ],
            estimatedTime: z.severity === 'CRITICAL' ? '24시간 이내' : '1주일 이내',
            references: z.cveId ? [cveUrl || z.cveId] : ['내부 분석 필요'],
          },
          complianceMapping: {
            ismsP: [],
            iso27001: [],
          },
          cveId: z.cveId,
          cvssScore: z.cvssScore,
          cvssVector: `CVSS:3.1/${z.severity === 'CRITICAL' ? 'AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H' : z.severity === 'HIGH' ? 'AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N' : 'AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:L'}`,
          falsePositiveRisk: 'LOW',
        };
      });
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