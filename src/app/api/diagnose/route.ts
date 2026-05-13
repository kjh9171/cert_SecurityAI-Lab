import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { sendDiagnosisCompleteNotification } from '@/lib/telegram-notify';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { randomUUID } from 'crypto';

const UPLOAD_DIR = join(process.cwd(), 'uploads');

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    });

    if (!user) return NextResponse.json({ error: '사용자 없음' }, { status: 404 });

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
    
    if (!file) {
      return NextResponse.json({ error: '파일 없음' }, { status: 400 });
    }

    const allowedTypes = ['text/plain', 'application/x-sh', 'application/x-shellscript'];
    const allowedExts = ['.txt', '.log', '.sh'];
    const ext = '.' + file.name.split('.').pop()?.toLowerCase();
    
    if (!allowedExts.includes(ext)) {
      return NextResponse.json({ error: '허용되지 않는 파일 형식' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const maxSize = 20 * 1024 * 1024;
    if (buffer.length > maxSize) {
      return NextResponse.json({ error: '파일 크기 초과 (최대 20MB)' }, { status: 400 });
    }

    await mkdir(UPLOAD_DIR, { recursive: true });
    const filename = `${randomUUID()}${ext}`;
    const filepath = join(UPLOAD_DIR, filename);
    await writeFile(filepath, buffer);

    const content = buffer.toString('utf-8');
    const lines = content.split('\n');
    
    const vulnerabilities: Array<{ category: string; severity: string; description: string; recommendation: string; line?: number }> = [];

    const vulnPatterns = [
      { pattern: /password\s*=\s*['"][^'"]+['"]/i, category: '민감정보 노출', severity: 'CRITICAL', recommendation: '비밀번호를 하드코딩하지 마세요.' },
      { pattern: /api[_-]?key\s*=\s*['"][^'"]+['"]/i, category: '민감정보 노출', severity: 'CRITICAL', recommendation: 'API 키를 환경변수로 관리하세요.' },
      { pattern: /chmod\s+777/i, category: '권한 관리', severity: 'HIGH', recommendation: '최소 권한 원칙을 적용하세요.' },
      { pattern: /chmod\s+755/i, category: '권한 관리', severity: 'MEDIUM', recommendation: '권한 설정을 확인하세요.' },
      { pattern: /sudo\s+.*\s+nopasswd/i, category: '권한 관리', severity: 'HIGH', recommendation: '비밀번호 없는 sudo를 제거하세요.' },
      { pattern: /permitrootlogin\s+(yes|without-password)/i, category: '원격접속', severity: 'HIGH', recommendation: 'root 원격접속을 비활성화하세요.' },
      { pattern: /passwordauthenti/i, category: '인증', severity: 'MEDIUM', recommendation: '키 기반 인증을 사용하세요.' },
      { pattern: /iptables.*-j\s+accept/i, category: '네트워크', severity: 'MEDIUM', recommendation: '방화벽 규칙을 검토하세요.' },
      { pattern: /selinux\s*=.*disabled/i, category: '보안 설정', severity: 'MEDIUM', recommendation: 'SELinux를 활성화하세요.' },
      { pattern: /firewalld\s+--disabled/i, category: '보안 설정', severity: 'MEDIUM', recommendation: '방화벽을 활성화하세요.' },
    ];

    lines.forEach((line, idx) => {
      for (const vp of vulnPatterns) {
        if (vp.pattern.test(line)) {
          vulnerabilities.push({
            category: vp.category,
            severity: vp.severity,
            description: line.substring(0, 100),
            recommendation: vp.recommendation,
            line: idx + 1,
          });
        }
      }
    });

    const report = await prisma.auditReport.create({
      data: {
        userId: user.id,
        fileName: file.name,
        filePath: filename,
        osType: content.includes('AIX') ? 'AIX' : 
                content.includes('HP-UX') ? 'HP-UX' : 
                content.includes('Solaris') ? 'SOLARIS' : 'LINUX',
        status: 'COMPLETED',
        totalChecks: lines.length,
        vulnCount: vulnerabilities.length,
        highCount: vulnerabilities.filter(v => v.severity === 'CRITICAL' || v.severity === 'HIGH').length,
        mediumCount: vulnerabilities.filter(v => v.severity === 'MEDIUM').length,
        lowCount: vulnerabilities.filter(v => v.severity === 'LOW').length,
        results: { vulnerabilities },
      },
    });

    // 텔레그램 알림 발송 (비동기, 실패해도 진단 완료不影响)
    sendDiagnosisCompleteNotification(user.email, report.id, vulnerabilities.length, {
      critical: vulnerabilities.filter(v => v.severity === 'CRITICAL').length,
      high: vulnerabilities.filter(v => v.severity === 'HIGH').length,
      medium: vulnerabilities.filter(v => v.severity === 'MEDIUM').length,
      low: vulnerabilities.filter(v => v.severity === 'LOW').length,
    }).catch(err => console.error('텔레그램 알림 실패:', err));

    return NextResponse.json({
      success: true,
      reportId: report.id,
      vulnCount: vulnerabilities.length,
      highCount: report.highCount,
      mediumCount: report.mediumCount,
      lowCount: report.lowCount,
    });
  } catch (error) {
    console.error('Diagnosis failed:', error);
    return NextResponse.json({ error: '진단 실패' }, { status: 500 });
  }
}