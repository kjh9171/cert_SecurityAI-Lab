import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import prisma from '@/lib/prisma';

export default async function Dashboard() {
  const session = await getServerSession(authOptions);
  
  const checklistCount = session?.user?.id 
    ? await prisma.checklistAnswer.count({ where: { userId: session.user.id } })
    : 0;

  const scanHistory = session?.user?.id
    ? await prisma.scanHistory.findMany({
        where: { userId: session.user.id },
        orderBy: { createdAt: 'desc' },
        take: 5,
      })
    : [];

  const yesCount = session?.user?.id
    ? await prisma.checklistAnswer.count({
        where: { userId: session.user.id, answer: 'yes' },
      })
    : 0;

  const noCount = session?.user?.id
    ? await prisma.checklistAnswer.count({
        where: { userId: session.user.id, answer: 'no' },
      })
    : 0;

  const complianceRate = checklistCount > 0 ? Math.round((yesCount / checklistCount) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-brand-primary">대시보드</h1>
          <p className="text-neutral-textSecondary mt-1">
            안녕하세요, <span className="font-semibold">{session?.user?.name}</span>님
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/checklist">
            <Button variant="primary">새 진단 시작</Button>
          </Link>
          <Link href="/scan">
            <Button variant="secondary">스캔 시작</Button>
          </Link>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="flex flex-col items-center justify-center py-8">
          <h3 className="text-sm font-medium mb-4 text-neutral-textSecondary uppercase tracking-wide">
            보안 준수율
          </h3>
          <div className="relative w-28 h-28 flex items-center justify-center rounded-full border-8 border-brand-accent bg-brand-accent/10">
            <span className="text-3xl font-bold text-brand-primary">{complianceRate}</span>
          </div>
          <p className="mt-4 text-xs text-neutral-textSecondary">체크리스트 기반 준수율</p>
        </Card>
        
        <Card className="col-span-2">
          <h3 className="text-sm font-medium mb-4 text-neutral-textSecondary uppercase tracking-wide">
            진단 현황
          </h3>
          <div className="flex space-x-3 mb-6">
            <div className="text-center p-4 bg-green-50 rounded-lg flex-1 border border-green-100">
              <Badge level="low" className="mb-2">적합</Badge>
              <div className="text-3xl font-bold text-status-low mt-1">{yesCount}</div>
            </div>
            <div className="text-center p-4 bg-red-50 rounded-lg flex-1 border border-red-100">
              <Badge level="critical" className="mb-2">미적합</Badge>
              <div className="text-3xl font-bold text-status-critical mt-1">{noCount}</div>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-lg flex-1 border border-gray-100">
              <Badge level="neutral" className="mb-2">전체</Badge>
              <div className="text-3xl font-bold text-neutral-textPrimary mt-1">{checklistCount}</div>
            </div>
          </div>
          <ProgressBar progress={complianceRate} label="전체 조치 진행률" />
        </Card>
      </div>
      
      {session?.user?.plan === 'FREE' && (
        <div className="bg-gradient-to-r from-brand-primary to-brand-accent rounded-xl p-6 text-white flex justify-between items-center">
          <div>
            <h3 className="text-lg font-bold mb-1">Pro 플랜으로 업그레이드하세요</h3>
            <p className="text-sm text-white/80">AI 자동 스캔, 무제한 체크리스트, ISMS-P 갭 분석 리포트 PDF 출력</p>
          </div>
          <Link href="/pricing">
            <Button variant="outline" className="border-white text-white hover:bg-white hover:text-brand-primary shrink-0 ml-4">
              요금제 보기 →
            </Button>
          </Link>
        </div>
      )}
      
      <Card>
        <h3 className="text-sm font-medium mb-4 text-neutral-textSecondary uppercase tracking-wide">
          최근 스캔 이력
        </h3>
        {scanHistory.length > 0 ? (
          <div className="space-y-3">
            {scanHistory.map((scan) => (
              <div key={scan.id} className="flex items-center p-3 border border-gray-100 rounded-lg hover:bg-gray-50 transition-colors">
                <span className="text-xl mr-3">🔍</span>
                <div className="flex-1">
                  <p className="font-medium text-sm text-neutral-textPrimary">{scan.target}</p>
                  <p className="text-xs text-neutral-textSecondary mt-0.5">
                    {new Date(scan.createdAt).toLocaleDateString('ko-KR')} · Score: {scan.score ?? '-'}
                  </p>
                </div>
                <Badge level={scan.status === 'COMPLETED' ? 'low' : scan.status === 'FAILED' ? 'critical' : 'medium'}>
                  {scan.status}
                </Badge>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-neutral-textSecondary">
            아직 스캔 이력이 없습니다. 첫 스캔을 시작해보세요!
          </div>
        )}
      </Card>
    </div>
  );
}
