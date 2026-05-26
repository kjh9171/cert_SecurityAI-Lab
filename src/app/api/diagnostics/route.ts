import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { checkDiagnosticLimit } from '@/lib/plan-guard';
import { logActivity } from '@/lib/activity';

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  const assetId = searchParams.get('assetId');

  try {
    if (id) {
      const diagnostic = await prisma.diagnostic.findUnique({
        where: { id, userId: session.user.id },
        include: {
          asset: { select: { name: true, type: true, address: true, os: true } },
          evaluations: { orderBy: { createdAt: 'desc' } },
        },
      });
      if (!diagnostic) {
        return NextResponse.json({ message: '진단을 찾을 수 없습니다.' }, { status: 404 });
      }
      // Parse JSON fields for the response
      return NextResponse.json({
        diagnostic: {
          ...diagnostic,
          openPorts: diagnostic.openPorts ? JSON.parse(diagnostic.openPorts) : null,
          services: diagnostic.services ? JSON.parse(diagnostic.services) : null,
          vulnerabilities: diagnostic.vulnerabilities ? JSON.parse(diagnostic.vulnerabilities) : [],
        },
      });
    }

    const where: Record<string, unknown> = { userId: session.user.id };
    if (assetId) where.assetId = assetId;

    const diagnostics = await prisma.diagnostic.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        asset: { select: { name: true, type: true, address: true } },
        _count: { select: { evaluations: true } },
      },
    });

    return NextResponse.json({ diagnostics });
  } catch (error) {
    return NextResponse.json({
      message: '조회 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  const limitCheck = await checkDiagnosticLimit(session.user.id);
  if (!limitCheck.allowed) {
    return NextResponse.json({
      message: limitCheck.reason || '이용 가능한 진단 횟수를 초과했습니다.',
      upgrade: true,
    }, { status: 403 });
  }

  try {
    const body = await req.json();
    const {
      assetId, ipAddress, hostname, osInfo, openPorts, services,
      vulnerabilities, status, startedAt, completedAt,
    } = body;

    if (!ipAddress) {
      return NextResponse.json({ message: 'IP 주소는 필수입니다.' }, { status: 400 });
    }

    const diagnostic = await prisma.diagnostic.create({
      data: {
        userId: session.user.id,
        assetId: assetId || null,
        ipAddress,
        hostname: hostname || null,
        osInfo: osInfo || null,
        openPorts: openPorts ? JSON.stringify(openPorts) : null,
        services: services ? JSON.stringify(services) : null,
        vulnerabilities: vulnerabilities ? JSON.stringify(vulnerabilities) : null,
        status: status || 'PENDING',
        startedAt: startedAt ? new Date(startedAt) : null,
        completedAt: completedAt ? new Date(completedAt) : null,
      },
    });

    // 활동 로그 기록
    await logActivity({
      userId: session.user.id,
      type: 'SCAN_ANALYZE',
      action: '서버 진단 생성',
      target: `IP: ${ipAddress}${hostname ? ` (${hostname})` : ''}`,
    });

    return NextResponse.json({ diagnostic }, { status: 201 });
  } catch (error) {
    return NextResponse.json({
      message: '진단 생성 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { id, ...updateData } = body;

    if (!id) {
      return NextResponse.json({ message: 'ID가 필요합니다.' }, { status: 400 });
    }

    // Stringify JSON fields
    const data: Record<string, unknown> = {};
    if (updateData.ipAddress) data.ipAddress = updateData.ipAddress;
    if (updateData.hostname) data.hostname = updateData.hostname;
    if (updateData.osInfo) data.osInfo = updateData.osInfo;
    if (updateData.openPorts) data.openPorts = JSON.stringify(updateData.openPorts);
    if (updateData.services) data.services = JSON.stringify(updateData.services);
    if (updateData.vulnerabilities) data.vulnerabilities = JSON.stringify(updateData.vulnerabilities);
    if (updateData.status) data.status = updateData.status;
    if (updateData.startedAt) data.startedAt = new Date(updateData.startedAt);
    if (updateData.completedAt) data.completedAt = new Date(updateData.completedAt);

    const diagnostic = await prisma.diagnostic.update({
      where: { id, userId: session.user.id },
      data,
    });

    return NextResponse.json({ diagnostic });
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

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ message: 'ID가 필요합니다.' }, { status: 400 });
  }

  try {
    await prisma.diagnostic.delete({ where: { id, userId: session.user.id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({
      message: '삭제 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}
