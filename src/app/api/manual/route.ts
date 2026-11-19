import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { meetsPlan, requirePlan } from '@/lib/plan-guard';
import { resolveWorkspace, WorkspaceError } from '@/lib/grc/tenancy';

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }
  const denied = await requirePlan('PRO');
  if (denied) return denied;

  // 조직 공유 수동 문서 — organizationId 지정 시 멤버십 검증 후 조직 문서만
  const { searchParams } = new URL(req.url);
  const organizationId = searchParams.get('organizationId') ?? undefined;
  if (organizationId) {
    try {
      const ws = await resolveWorkspace(session.user.id, { organizationId });
      const manuals = await prisma.operationManual.findMany({
        where: ws.organizationId ? { organizationId: ws.organizationId } : { userId: session.user.id, organizationId: null },
        orderBy: { updatedAt: 'desc' },
        include: { approver: { select: { name: true, email: true } } },
      });
      return NextResponse.json({ manuals, workspace: { organizationId: ws.organizationId, role: ws.role } });
    } catch (error) {
      if (error instanceof WorkspaceError) {
        return NextResponse.json({ message: error.message }, { status: 403 });
      }
      throw error;
    }
  }

  const userRole = session.user.role;
  const userCompany = session.user.company;
  let userIdFilter: { userId: string } | { userId: { in: string[] } } | undefined = { userId: session.user.id };

  if (userRole === 'ADMIN') {
    userIdFilter = undefined;
  } else if (userRole === 'MANAGER' && userCompany) {
    const companyUsers = await prisma.user.findMany({
      where: { company: userCompany },
      select: { id: true },
    });
    userIdFilter = { userId: { in: companyUsers.map(u => u.id) } };
  }

  const manuals = await prisma.operationManual.findMany({
    where: userIdFilter,
    orderBy: { updatedAt: 'desc' },
    include: {
      approver: { select: { name: true, email: true } },
    },
  });

  return NextResponse.json({ manuals });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  if (!meetsPlan(session.user.plan, 'PRO')) {
    return NextResponse.json({ message: '프로 플랜 이상에서만 이용 가능한 기능입니다.' }, { status: 403 });
  }

  const { id, title, content, version, status } = await req.json();

  if (!title || !content) {
    return NextResponse.json({ message: '제목과 내용을 입력해주세요.' }, { status: 400 });
  }

  try {
    let manual;
    if (id) {
      manual = await prisma.operationManual.update({
        where: { id, userId: session.user.id },
        data: { title, content, version: version || '1.0', status: status || 'draft' },
      });
    } else {
      manual = await prisma.operationManual.create({
        data: {
          userId: session.user.id,
          title,
          content,
          version: version || '1.0',
          status: status || 'draft',
        },
      });
    }

    await prisma.manualVersion.create({
      data: {
        manualId: manual.id,
        userId: session.user.id,
        title: manual.title,
        content: manual.content,
        version: manual.version,
        status: manual.status,
        domain: manual.domain,
        area: manual.area,
        changeLog: content !== manual.content ? `Version ${manual.version} saved` : null,
      },
    });

    return NextResponse.json({ manual });
  } catch (error) {
    return NextResponse.json({
      message: '저장 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  if (!meetsPlan(session.user.plan, 'PRO')) {
    return NextResponse.json({ message: '프로 플랜 이상에서만 이용 가능한 기능입니다.' }, { status: 403 });
  }

  const { id, status, title, content, domain, area, approvedBy, approvedAt, signature } = await req.json();

  if (!id) {
    return NextResponse.json({ message: 'ID가 필요합니다.' }, { status: 400 });
  }

  try {
    const data: Record<string, unknown> = {};
    if (status) data.status = status;
    if (title) data.title = title;
    if (content) data.content = content;
    if (domain) data.domain = domain;
    if (area) data.area = area;

    if (status === 'published') {
      if (approvedBy) data.approvedBy = approvedBy;
      if (approvedAt) data.approvedAt = new Date(approvedAt);
      if (signature) data.signature = signature;
    }

    // If returning to draft from rejected, clear rejection data
    if (status === 'draft') {
      data.rejectReason = null;
    }

    const manual = await prisma.operationManual.update({
      where: { id, userId: session.user.id },
      data,
    });

    // If submitted, create notification
    if (status === 'submitted') {
      try {
        const { notifySpecSubmitted } = await import('@/lib/notifications');
        await notifySpecSubmitted(session.user.id, id, manual.title);
      } catch { /* notification is best-effort */ }
    }

    return NextResponse.json({ manual });
  } catch (error) {
    return NextResponse.json({
      message: '수정 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }
  const denied = await requirePlan('PRO');
  if (denied) return denied;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');

  if (!id) {
    return NextResponse.json({ message: 'ID가 필요합니다.' }, { status: 400 });
  }

  try {
    await prisma.operationManual.delete({
      where: { id, userId: session.user.id },
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ message: '삭제 중 오류가 발생했습니다.' }, { status: 500 });
  }
}
