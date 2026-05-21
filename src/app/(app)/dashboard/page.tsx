import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import prisma from '@/lib/prisma';

interface ScanRecord {
  id: string;
  originalName: string;
  target?: string;
  status: string;
  score: number | null;
  createdAt: Date;
}

export default async function Dashboard() {
  const session = await getServerSession(authOptions);
  
  let checklistCount = 0;
  let scanCount = 0;
  let gapCount = 0;
  let yesCount = 0;
  let noCount = 0;
  let naCount = 0;
  let scanUploads: ScanRecord[] = [];
  let assetCount = 0;
  let reportCount = 0;

  if (session?.user?.id) {
    try {
      checklistCount = await prisma.checklistAnswer.count({ where: { userId: session.user.id } });
      yesCount = await prisma.checklistAnswer.count({ where: { userId: session.user.id, answer: 'yes' } });
      noCount = await prisma.checklistAnswer.count({ where: { userId: session.user.id, answer: 'no' } });
      naCount = await prisma.checklistAnswer.count({ where: { userId: session.user.id, answer: 'na' } });
    } catch { /* ignore */ }

    try {
      assetCount = await prisma.asset.count({ where: { userId: session.user.id } });
    } catch { /* ignore */ }

    try {
      reportCount = await prisma.report.count({ where: { userId: session.user.id } });
    } catch { /* ignore */ }

    try {
      const scans = await prisma.scanUpload.findMany({
        where: { userId: session.user.id },
        orderBy: { createdAt: 'desc' },
        take: 5,
      });
      scanUploads = scans.map((s) => ({
        id: s.id,
        originalName: s.originalName,
        status: s.status,
        score: s.score,
        createdAt: s.createdAt,
      }));
      scanCount = scans.length;
    } catch {
      try {
        const legacyScans = await prisma.scanHistory.findMany({
          where: { userId: session.user.id },
          orderBy: { createdAt: 'desc' },
          take: 5,
        });
        scanUploads = legacyScans.map((s) => ({
          id: s.id,
          originalName: s.target,
          target: s.target,
          status: s.status === 'COMPLETED' ? 'analyzed' : s.status === 'FAILED' ? 'failed' : 'pending',
          score: s.score,
          createdAt: s.createdAt,
        }));
        scanCount = legacyScans.length;
      } catch { /* ignore */ }
    }

    try {
      gapCount = await prisma.gapAnalysis.count({ where: { userId: session.user.id } });
    } catch { /* ignore */ }
  }

  const complianceRate = checklistCount > 0 ? Math.round((yesCount / checklistCount) * 100) : 0;
  const scoreColor = complianceRate >= 80 ? '#22C55E' : complianceRate >= 60 ? '#F59E0B' : '#EF4444';

  return (
    <div className="space-y-6">
      {/* 헤더 */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-primary">대시보드</h1>
          <p className="text-neutral-textSecondary mt-1">
            안녕하세요, <span className="font-semibold">{session?.user?.name}</span>님
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/checklist">
            <Button variant="primary">자가진단 시작</Button>
          </Link>
          <Link href="/scan">
            <Button variant="secondary">서버진단</Button>
          </Link>
        </div>
      </div>

      {/* 보안 점수 + 위험 현황 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* 보안 점수 */}
        <Card className="flex flex-col items-center justify-center py-8">
          <h3 className="text-sm font-medium mb-4 text-neutral-textSecondary uppercase tracking-wide">보안 준수율</h3>
          <div
            className="w-28 h-28 rounded-full flex flex-col items-center justify-center"
            style={{ border: `6px solid ${scoreColor}`, backgroundColor: `${scoreColor}10` }}
          >
            <span className="text-3xl font-extrabold" style={{ color: scoreColor }}>{complianceRate}</span>
            <span className="text-xs text-neutral-textSecondary">/ 100</span>
          </div>
          <p className="mt-4 text-xs text-neutral-textSecondary">
            {complianceRate >= 80 ? '양호' : complianceRate >= 60 ? '주의 필요' : '위험'}
          </p>
          <p className="text-xs text-neutral-textSecondary mt-1">체크리스트 기반</p>
        </Card>

        {/* 위험 현황 */}
        <Card>
          <h3 className="text-sm font-medium mb-4 text-neutral-textSecondary uppercase tracking-wide">위험 현황</h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="text-center p-3 bg-red-50 rounded-lg border border-red-100">
              <div className="text-2xl font-bold text-status-critical">{noCount}</div>
              <Badge level="critical" className="mt-1">미적합</Badge>
            </div>
            <div className="text-center p-3 bg-green-50 rounded-lg border border-green-100">
              <div className="text-2xl font-bold text-status-low">{yesCount}</div>
              <Badge level="low" className="mt-1">적합</Badge>
            </div>
            <div className="text-center p-3 bg-gray-50 rounded-lg border border-gray-100">
              <div className="text-2xl font-bold text-gray-500">{naCount}</div>
              <Badge level="neutral" className="mt-1">해당없음</Badge>
            </div>
            <div className="text-center p-3 bg-blue-50 rounded-lg border border-blue-100">
              <div className="text-2xl font-bold text-brand-accent">{checklistCount}</div>
              <span className="text-xs text-neutral-textSecondary">전체 응답</span>
            </div>
          </div>
        </Card>

        {/* 진행률 */}
        <Card>
          <h3 className="text-sm font-medium mb-4 text-neutral-textSecondary uppercase tracking-wide">조치 진행률</h3>
          <ProgressBar progress={complianceRate} label="전체 조치 진행률" />
          <div className="mt-4 space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-neutral-textSecondary">적합</span>
              <span className="font-bold text-green-500">{yesCount}건</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-neutral-textSecondary">미적합</span>
              <span className="font-bold text-red-500">{noCount}건</span>
            </div>
          </div>
        </Card>
      </div>

      {/* 통계 카드 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Link href="/assets">
          <Card className="hover:shadow-md transition-shadow cursor-pointer text-center p-4">
            <div className="text-3xl mb-2">🖥️</div>
            <p className="text-2xl font-bold text-brand-primary">{assetCount}</p>
            <p className="text-xs text-neutral-textSecondary mt-1">등록 자산</p>
          </Card>
        </Link>
        <Link href="/scan">
          <Card className="hover:shadow-md transition-shadow cursor-pointer text-center p-4">
            <div className="text-3xl mb-2">🔍</div>
            <p className="text-2xl font-bold text-brand-accent">{scanCount}</p>
            <p className="text-xs text-neutral-textSecondary mt-1">진단 횟수</p>
          </Card>
        </Link>
        <Link href="/gap">
          <Card className="hover:shadow-md transition-shadow cursor-pointer text-center p-4">
            <div className="text-3xl mb-2">📊</div>
            <p className="text-2xl font-bold text-status-high">{gapCount}</p>
            <p className="text-xs text-neutral-textSecondary mt-1">Gap 분석</p>
          </Card>
        </Link>
        <Link href="/reports">
          <Card className="hover:shadow-md transition-shadow cursor-pointer text-center p-4">
            <div className="text-3xl mb-2">📄</div>
            <p className="text-2xl font-bold text-status-medium">{reportCount}</p>
            <p className="text-xs text-neutral-textSecondary mt-1">보고서</p>
          </Card>
        </Link>
      </div>

      {/* 업그레이드 배너 */}
      {session?.user?.plan === 'FREE' && (
        <Link href="/pricing">
          <div className="bg-gradient-to-r from-brand-primary to-brand-accent rounded-xl p-6 text-white flex flex-col sm:flex-row justify-between items-center gap-4 cursor-pointer hover:opacity-90 transition-opacity">
            <div>
              <h3 className="text-lg font-bold mb-1">Pro 플랜으로 업그레이드하세요</h3>
              <p className="text-sm text-white/80">무제한 진단, ISMS-P 갭 분석, PDF 보고서, 운영명세서</p>
            </div>
            <Button variant="outline" className="border-white text-white hover:bg-white hover:text-brand-primary shrink-0">
              요금제 보기 →
            </Button>
          </div>
        </Link>
      )}

      {/* 빠른 액션 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link href="/checklist">
          <Card className="hover:shadow-md transition-shadow cursor-pointer p-5 border-l-4 border-l-brand-accent">
            <h3 className="font-bold text-neutral-textPrimary mb-1">📋 자가진단 계속하기</h3>
            <p className="text-xs text-neutral-textSecondary">체크리스트 {checklistCount > 0 ? `${checklistCount}개 응답 완료` : '아직 시작하지 않았습니다'}</p>
          </Card>
        </Link>
        <Link href="/scan">
          <Card className="hover:shadow-md transition-shadow cursor-pointer p-5 border-l-4 border-l-brand-primary">
            <h3 className="font-bold text-neutral-textPrimary mb-1">🔍 서버진단 시작</h3>
            <p className="text-xs text-neutral-textSecondary">스크립트 다운로드 → 결과 업로드 → AI 분석</p>
          </Card>
        </Link>
        <Link href="/gap">
          <Card className="hover:shadow-md transition-shadow cursor-pointer p-5 border-l-4 border-l-status-high">
            <h3 className="font-bold text-neutral-textPrimary mb-1">📊 Gap 분석</h3>
            <p className="text-xs text-neutral-textSecondary">ISMS-P 101개 통제항목 준수 현황</p>
          </Card>
        </Link>
      </div>

      {/* 최근 서버진단 이력 */}
      <Card>
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-sm font-medium text-neutral-textSecondary uppercase tracking-wide">최근 서버진단 이력</h3>
          <Link href="/scan" className="text-xs text-brand-accent hover:underline">전체 보기 →</Link>
        </div>
        {scanUploads.length > 0 ? (
          <div className="space-y-3">
            {scanUploads.map((scan) => (
              <Link href="/scan" key={scan.id}>
                <div className="flex items-center p-3 border border-gray-100 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer">
                  <span className="text-xl mr-3">📊</span>
                  <div className="flex-1">
                    <p className="font-medium text-sm text-neutral-textPrimary">{scan.originalName || scan.target}</p>
                    <p className="text-xs text-neutral-textSecondary mt-0.5">
                      {new Date(scan.createdAt).toLocaleDateString('ko-KR')} · Score: {scan.score ?? '-'}
                    </p>
                  </div>
                  <Badge level={scan.status === 'analyzed' || scan.status === 'COMPLETED' ? 'low' : scan.status === 'failed' || scan.status === 'FAILED' ? 'critical' : 'medium'}>
                    {scan.status === 'analyzed' || scan.status === 'COMPLETED' ? '분석완료' : scan.status === 'failed' || scan.status === 'FAILED' ? '실패' : '대기중'}
                  </Badge>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-neutral-textSecondary">
            아직 서버진단 이력이 없습니다.
            <Link href="/scan" className="block mt-2 text-brand-accent hover:underline">첫 진단 시작하기 →</Link>
          </div>
        )}
      </Card>
    </div>
  );
}
