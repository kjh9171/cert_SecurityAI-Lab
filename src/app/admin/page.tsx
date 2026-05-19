import { prisma } from '@/lib/prisma';
import Link from 'next/link';

export default async function AdminDashboard() {
  // DB에서 데이터 실시간 조회
  const totalUsers = await prisma.user.count();
  const totalAdmins = await prisma.user.count({ where: { role: { in: ['ADMIN', 'SUPER_ADMIN'] } } });
  
  // 자산 및 진단 데이터 (현재 DB 구조 상 유저가 생성한 시스템 자산을 추적한다고 가정)
  // FileUpload나 AuditReport를 임시로 자산 진단 결과로 사용
  const totalReports = await prisma.auditReport.count();
  const completedReports = await prisma.auditReport.count({ where: { status: 'COMPLETED' } });
  
  // 최근 활동 로그 조회
  const recentLogs = await prisma.systemLog.findMany({
    take: 5,
    orderBy: { createdAt: 'desc' },
    include: { user: true }
  });

  const kpis = [
    { label: '총 이용자', value: totalUsers.toString(), change: '실시간', color: '#378ADD' },
    { label: '관리자', value: totalAdmins.toString(), change: '실시간', color: '#639922' },
    { label: '등록 진단', value: totalReports.toString(), change: '실시간', color: '#EF9F27' },
    { label: '진단 완료', value: completedReports.toString(), change: `${totalReports > 0 ? Math.round((completedReports/totalReports)*100) : 0}%`, color: '#378ADD' },
  ];

  return (
    <>
      <header className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-semibold">관리자 대시보드</h1>
          <p className="mt-1 text-sm text-slate-500">시스템 전체 상태와 관리 기능을 한눈에 확인하세요 (DB 연동됨)</p>
        </div>
        <div className="px-5 py-3 bg-white rounded-lg shadow-sm text-base font-medium">
          <span className="text-slate-500">환영합니다,</span> 최고관리자님!
        </div>
      </header>

      <section className="grid grid-cols-[repeat(4,1fr)] gap-4 mb-6">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="bg-white rounded-xl p-5 shadow-sm">
            <div className="text-sm text-slate-500 mb-1">{kpi.label}</div>
            <div className={`text-3xl font-semibold ${kpi.color === '#639922' ? 'text-green-500' : kpi.color === '#EF9F27' ? 'text-yellow-500' : 'text-blue-500'}`}>
              {kpi.value}
            </div>
            <div className="text-xs text-slate-400">{kpi.change}</div>
          </div>
        ))}
      </section>

      <div className="grid grid-cols-[2fr_1fr] gap-5">
        <section className="bg-white rounded-xl p-5 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-base font-semibold">최근 시스템 활동</h2>
            <Link href="/admin/logs" className="px-3 py-1.5 bg-sky-50 text-blue-600 text-xs rounded-md cursor-pointer hover:bg-sky-100 transition-colors">전체 보기</Link>
          </div>
          <div className="flex flex-col gap-3">
            {recentLogs.length > 0 ? recentLogs.map((log) => (
              <div key={log.id} className="px-4 py-3 bg-slate-50 rounded-lg text-sm">
                <div className="font-medium mb-1 flex items-center justify-between">
                  <span>{log.message}</span>
                  <span className={`text-xs px-2 py-0.5 rounded ${log.level === 'ERROR' ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>{log.level}</span>
                </div>
                <div className="flex gap-3 text-xs text-slate-500">
                  <span><strong>{log.category}</strong></span>
                  <span>·</span>
                  <span>{log.user?.email || 'System'}</span>
                  <span>·</span>
                  <span>{new Date(log.createdAt).toLocaleString()}</span>
                </div>
              </div>
            )) : (
              <div className="text-sm text-slate-500 p-4 text-center">최근 활동이 없습니다.</div>
            )}
          </div>
        </section>

        <section className="bg-white rounded-xl p-5 shadow-sm">
          <h2 className="text-base font-semibold mb-4">빠른 액세스</h2>
          <div className="flex flex-col gap-2.5">
            {[
              { label: '유저 목록 조회', path: '/admin/users' },
              { label: '진단 스크립트 관리', path: '/admin/scripts' },
              { label: '진단 결과 검토', path: '/admin/diagnoses' },
              { label: '고객센터 문의', path: '/admin/support' }
            ].map((action) => (
              <Link 
                key={action.label}
                href={action.path}
                className="flex items-center gap-2.5 p-2.5 bg-sky-50 rounded-lg text-blue-700 text-sm font-medium hover:bg-sky-100 transition-colors"
              >
                <div className="w-5 h-5 bg-blue-100 rounded-md flex items-center justify-center text-xs">⚡</div>
                {action.label}
              </Link>
            ))}
          </div>
        </section>
      </div>

      <section className="bg-white rounded-xl p-5 shadow-sm mt-6">
        <h2 className="text-base font-semibold mb-4">시스템 상태</h2>
        <div className="grid grid-cols-[repeat(4,1fr)] gap-4">
          {[
            { label: '데이터베이스', status: '연결됨', color: '#639922' },
            { label: '인증 서비스', status: '정상', color: '#639922' },
            { label: '파일 저장소', status: '연결됨', color: '#639922' },
            { label: 'AI 분석기', status: '가용', color: '#378ADD' },
          ].map((item) => (
            <div key={item.label} className={`py-3 px-4 rounded-lg text-center text-sm font-medium ${item.status === '연결됨' || item.status === '정상' || item.status === '가용' ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
              <div className="mb-1">{item.label}</div>
              <div className="text-xs opacity-80">{item.status}</div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
