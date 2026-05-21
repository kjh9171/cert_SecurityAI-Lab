import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import prisma from '@/lib/prisma';
import { User as PrismaUser } from '@prisma/client';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

export default async function AdminPage() {
  // 서버에서 세션 조회 후 관리자 권한 검증
  const session = await getServerSession(authOptions);
  
  if (session?.user?.role !== 'ADMIN') {
    redirect('/dashboard');
  }

  // 전체 유저 목록 조회 (최신순)
  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' }
  });

  const totalUsers = users.length;
  const proUsers = users.filter((u: PrismaUser) => u.plan === 'PRO').length;
  const enterpriseUsers = users.filter((u: PrismaUser) => u.plan === 'ENTERPRISE').length;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-brand-primary">관리자 대시보드</h1>
      
      {/* 요약 지표 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="text-center">
          <p className="text-sm text-neutral-textSecondary mb-2">전체 회원</p>
          <p className="text-4xl font-bold text-brand-primary">{totalUsers}</p>
        </Card>
        <Card className="text-center">
          <p className="text-sm text-neutral-textSecondary mb-2">Pro 구독자</p>
          <p className="text-4xl font-bold text-brand-accent">{proUsers}</p>
        </Card>
        <Card className="text-center">
          <p className="text-sm text-neutral-textSecondary mb-2">Enterprise 구독자</p>
          <p className="text-4xl font-bold text-brand-primary">{enterpriseUsers}</p>
        </Card>
      </div>

      {/* 회원 목록 테이블 */}
      <Card>
        <h3 className="text-lg font-medium mb-4 text-neutral-textSecondary">전체 회원 목록</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm text-left">
            <thead className="text-xs text-neutral-textSecondary uppercase bg-gray-50 border-b">
              <tr>
                <th className="px-6 py-3">이름 / 회사</th>
                <th className="px-6 py-3">이메일</th>
                <th className="px-6 py-3">권한</th>
                <th className="px-6 py-3">플랜</th>
                <th className="px-6 py-3">가입일</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user: PrismaUser) => (
                <tr key={user.id} className="bg-white border-b hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 font-medium text-neutral-textPrimary">{user.name || '-'}</td>
                  <td className="px-6 py-4 text-neutral-textSecondary">{user.email}</td>
                  <td className="px-6 py-4">
                    <Badge level={user.role === 'ADMIN' ? 'critical' : 'neutral'}>
                      {user.role}
                    </Badge>
                  </td>
                  <td className="px-6 py-4">
                    <Badge level={
                      user.plan === 'ENTERPRISE' ? 'high' :
                      user.plan === 'PRO' ? 'medium' : 'low'
                    }>
                      {user.plan}
                    </Badge>
                  </td>
                  <td className="px-6 py-4 text-neutral-textSecondary">
                    {new Date(user.createdAt).toLocaleDateString('ko-KR')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {users.length === 0 && (
            <div className="text-center py-12 text-neutral-textSecondary">
              가입된 회원이 없습니다.
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
