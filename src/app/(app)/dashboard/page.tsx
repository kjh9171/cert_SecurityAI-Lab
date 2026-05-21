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

  const scanUploads = session?.user?.id
    ? await prisma.scanUpload.findMany({
        where: { userId: session.user.id },
        orderBy: { createdAt: 'desc' },
        take: 5,
      })
    : [];

  const gapAnalyses = session?.user?.id
    ? await prisma.gapAnalysis.count({
        where: { userId: session.user.id },
      })
    : 0;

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
            <Button variant="secondary">서버진단</Button>
          </Link>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="flex flex-col items-center justify-center py-8">
          <h3 className="text-sm font-medium mb-4 text-neutral-textSecondary uppercase tracking-wide">
            보안 준수율
          </h3>
          <div className="relative w-28 h-28 flex items-center justify-center rounded-full border-8 border-brand-accent bg-brand-accent/10">
            <span className="text-3xl font-bold text-brand-primary">{complianceRate}</span>
          </div>
          <p className="mt-4 text-xs text-neutral-textSecondary">체크리스트 기반 준수율</p>
        </Card>
        
        <Card className="text-center">
          <p className="text-xs text-neutral-textSecondary mb-2">서버진단</p>
          <p className="text-3xl font-bold text-brand-primary">{scanUploads.length}</p>
          <p className="text-xs text-neutral-textSecondary mt-1">회 실시</p>
        </Card>

        <Card className="text-center">
          <p className="text-xs text-neutral-textSecondary mb-2">갭 분석</p>
          <p className="text-3xl font-bold text-brand-accent">{gapAnalyses}</p>
          <p className="text-xs text-neutral-textSecondary mt-1">항목 평가</p>
        </Card>
        
        <Card className="col-span-2 md:col-span-1">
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
          최근 서버진단 이력
        </h3>
        {scanUploads.length > 0 ? (
          <div className="space-y-3">
            {scanUploads.map((scan) => (
              <Link href="/scan" key={scan.id}>
                <div className="flex items-center p-3 border border-gray-100 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer">
                  <span className="text-xl mr-3">📊</span>
                  <div className="flex-1">
                    <p className="font-medium text-sm text-neutral-textPrimary">{scan.originalName}</p>
                    <p className="text-xs text-neutral-textSecondary mt-0.5">
                      {new Date(scan.createdAt).toLocaleDateString('ko-KR')} · Score: {scan.score ?? '-'}
                    </p>
                  </div>
                  <Badge level={scan.status === 'analyzed' ? 'low' : scan.status === 'failed' ? 'critical' : 'medium'}>
                    {scan.status === 'analyzed' ? '분석완료' : scan.status === 'failed' ? '실패' : '대기중'}
                  </Badge>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-neutral-textSecondary">
            아직 서버진단 이력이 없습니다. 스크립트를 다운로드하여 실행 후 결과 파일을 업로드하세요.
          </div>
        )}
      </Card>
    </div>
  );
}
