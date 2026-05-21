import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const tab = searchParams.get('tab') || 'users';

  const totalUsers = await prisma.user.count();
  const freeUsers = await prisma.user.count({ where: { plan: 'FREE' } });
  const proUsers = await prisma.user.count({ where: { plan: 'PRO' } });
  const enterpriseUsers = await prisma.user.count({ where: { plan: 'ENTERPRISE' } });
  const totalScans = await prisma.scanUpload.count();
  const totalChecklists = await prisma.checklistAnswer.count();
  const totalGapAnalyses = await prisma.gapAnalysis.count();
  const totalInquiries = await prisma.inquiry.count();
  const pendingInquiries = await prisma.inquiry.count({ where: { status: 'PENDING' } });
  const totalNotices = await prisma.notice.count();
  const totalManuals = await prisma.operationManual.count();
  const totalReports = await prisma.report.count();

  const mrr = proUsers * 95220 + enterpriseUsers * 688620;

  const stats = {
    totalUsers, freeUsers, proUsers, enterpriseUsers,
    totalScans, totalChecklists, totalGapAnalyses,
    totalInquiries, pendingInquiries, totalNotices, totalManuals, totalReports,
    mrr,
  };

  if (tab === 'users') {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true, name: true, email: true, role: true, plan: true,
        company: true, phone: true, createdAt: true, updatedAt: true,
        _count: {
          select: {
            assets: true, scanUploads: true, checklistAnswers: true,
            gapAnalyses: true, operationManuals: true, inquiries: true, reports: true,
          },
        },
      },
    });
    return NextResponse.json({ users, stats });
  }

  if (tab === 'scans') {
    const scans = await prisma.scanUpload.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        user: { select: { name: true, email: true } },
        asset: { select: { name: true, type: true } },
      },
    });
    return NextResponse.json({ scans, stats });
  }

  if (tab === 'inquiries') {
    const inquiries = await prisma.inquiry.findMany({
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { name: true, email: true } } },
    });
    return NextResponse.json({ inquiries, stats });
  }

  if (tab === 'notices') {
    const notices = await prisma.notice.findMany({
      orderBy: [{ pinned: 'desc' }, { createdAt: 'desc' }],
    });
    return NextResponse.json({ notices, stats });
  }

  if (tab === 'manuals') {
    const manuals = await prisma.operationManual.findMany({
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { name: true, email: true } } },
    });
    return NextResponse.json({ manuals, stats });
  }

  if (tab === 'assets') {
    const assets = await prisma.asset.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: { user: { select: { name: true, email: true } } },
    });
    return NextResponse.json({ assets, stats });
  }

  return NextResponse.json({ stats });
}

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
  }

  const body = await req.json();
  const { action } = body;

  if (action === 'updateUser') {
    const { userId, plan, role } = body;
    if (!userId) return NextResponse.json({ message: '사용자 ID 필요' }, { status: 400 });
    const updateData: Record<string, string> = {};
    if (plan && ['FREE', 'PRO', 'ENTERPRISE'].includes(plan)) updateData.plan = plan;
    if (role && ['USER', 'ADMIN'].includes(role)) updateData.role = role;
    if (Object.keys(updateData).length === 0) return NextResponse.json({ message: '변경 항목 없음' }, { status: 400 });
    const user = await prisma.user.update({ where: { id: userId }, data: updateData });
    return NextResponse.json({ user });
  }

  if (action === 'updateInquiry') {
    const { id, answer, status } = body;
    if (!id) return NextResponse.json({ message: 'ID 필요' }, { status: 400 });
    const inquiry = await prisma.inquiry.update({
      where: { id },
      data: {
        answer: answer ?? undefined,
        status: status ?? undefined,
        answeredBy: answer ? session.user.id : undefined,
        answeredAt: answer ? new Date() : undefined,
      },
    });
    return NextResponse.json({ inquiry });
  }

  if (action === 'updateNotice') {
    const { id, title, content, type, pinned } = body;
    if (!id) return NextResponse.json({ message: 'ID 필요' }, { status: 400 });
    const notice = await prisma.notice.update({
      where: { id },
      data: {
        title: title ?? undefined,
        content: content ?? undefined,
        type: type ?? undefined,
        pinned: pinned ?? undefined,
      },
    });
    return NextResponse.json({ notice });
  }

  return NextResponse.json({ message: '알 수 없는 액션' }, { status: 400 });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
  }

  const body = await req.json();
  const { action } = body;

  if (action === 'createNotice') {
    const { title, content, type, pinned } = body;
    if (!title || !content) return NextResponse.json({ message: '제목과 내용 필요' }, { status: 400 });
    const notice = await prisma.notice.create({
      data: { title, content, type: type || 'GENERAL', pinned: pinned || false, createdBy: session.user.id },
    });
    return NextResponse.json({ notice });
  }

  return NextResponse.json({ message: '알 수 없는 액션' }, { status: 400 });
}

export async function DELETE(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const userId = searchParams.get('userId');
  const noticeId = searchParams.get('noticeId');
  const inquiryId = searchParams.get('inquiryId');

  if (userId) {
    if (userId === session.user.id) return NextResponse.json({ message: '자기 자신은 삭제할 수 없습니다.' }, { status: 400 });
    await prisma.user.delete({ where: { id: userId } });
    return NextResponse.json({ success: true });
  }

  if (noticeId) {
    await prisma.notice.delete({ where: { id: noticeId } });
    return NextResponse.json({ success: true });
  }

  if (inquiryId) {
    await prisma.inquiry.delete({ where: { id: inquiryId } });
    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ message: '삭제 대상 필요' }, { status: 400 });
}
