import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { Prisma } from '@prisma/client';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { adminRouteGuard } from '@/lib/permissions';

export async function POST(req: Request) {
  const guard = await adminRouteGuard('POST');
  if (!guard.allowed) return guard.response!;

  const body = await req.json();
  const { ids, dateRange, status } = body;

  const where: Prisma.ScanUploadWhereInput = {};

  if (ids && Array.isArray(ids) && ids.length > 0) {
    where.id = { in: ids };
  } else {
    if (dateRange) {
      const { startDate, endDate } = dateRange;
      if (startDate || endDate) {
        where.createdAt = {
          ...(startDate ? { gte: new Date(startDate) } : {}),
          ...(endDate ? { lte: new Date(endDate) } : {}),
        };
      }
    }
    
    if (status) {
      where.status = status;
    }
  }

  try {
    const totalCount = await prisma.scanUpload.count({ where });
    
    if (totalCount === 0) {
      return NextResponse.json({ 
        message: '삭제할 진단 내역이 없습니다.' 
      }, { status: 400 });
    }

    const scansToDelete = await prisma.scanUpload.findMany({
      where,
      select: { id: true }
    });
    const scanIds = scansToDelete.map(s => s.id);

    await prisma.vulnerability.deleteMany({
      where: {
        scanUploadId: {
          in: scanIds
        }
      }
    });

    await prisma.scanUpload.deleteMany({ where });

    return NextResponse.json({ 
      message: `${totalCount}개의 진단 내역이 삭제되었습니다.`,
      deletedCount: totalCount
    });
  } catch {
    return NextResponse.json({ 
      message: '대량 삭제 중 오류가 발생했습니다.' 
    }, { status: 500 });
  }
}

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const dateRange = searchParams.get('dateRange');
  const status = searchParams.get('status');

  const where: Prisma.ScanUploadWhereInput = {};
  
  if (status) {
    where.status = status as Prisma.ScanUploadWhereInput['status'];
  }
  
  if (dateRange) {
    const [startDate, endDate] = dateRange.split(',');
    if (startDate || endDate) {
      where.createdAt = {
        ...(startDate ? { gte: new Date(startDate) } : {}),
        ...(endDate ? { lte: new Date(endDate) } : {}),
      };
    }
  }

  try {
    const [scans, total] = await Promise.all([
      prisma.scanUpload.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          fileName: true,
          originalName: true,
          status: true,
          score: true,
          createdAt: true,
          userId: true
        }
      }),
      prisma.scanUpload.count({ where })
    ]);

    return NextResponse.json({
      scans,
      total,
      dateRange: { startDate: dateRange?.split(',')[0], endDate: dateRange?.split(',')[1] },
      status
    });
  } catch {
    return NextResponse.json({ 
      message: '진단 내역을 불러오는 중 오류가 발생했습니다.' 
    }, { status: 500 });
  }
}