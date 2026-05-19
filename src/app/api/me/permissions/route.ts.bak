import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getUserPermissions, ensureDefaultPermissions } from '@/lib/permissions';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 });
    }

    await ensureDefaultPermissions(session.user.id);
    const permissions = await getUserPermissions(session.user.id);

    return NextResponse.json(permissions);
  } catch (error) {
    console.error('Failed to fetch permissions:', error);
    return NextResponse.json({ error: '권한 조회 실패' }, { status: 500 });
  }
}
