import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getUserPermissions, upsertUserPermission } from '@/lib/permissions';

export const dynamic = 'force-dynamic';

export async function GET(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const permissions = await getUserPermissions(params.id);
    return NextResponse.json(permissions);
  } catch (error) {
    console.error('Failed to fetch permissions:', error);
    return NextResponse.json({ error: '권한 조회 실패' }, { status: 500 });
  }
}

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const body = await request.json();
    const { permissions } = body;

    if (!Array.isArray(permissions)) {
      return NextResponse.json({ error: '유효하지 않은 권한 데이터' }, { status: 400 });
    }

    await Promise.all(
      permissions.map((p: any) =>
        upsertUserPermission(params.id, p.pageKey, p.canRead, p.canWrite)
      )
    );

    const updatedPermissions = await getUserPermissions(params.id);
    return NextResponse.json(updatedPermissions);
  } catch (error) {
    console.error('Failed to update permissions:', error);
    return NextResponse.json({ error: '권한 수정 실패' }, { status: 500 });
  }
}
