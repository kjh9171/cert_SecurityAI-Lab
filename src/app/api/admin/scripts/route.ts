import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifySession } from '@/lib/auth'; // Ensure this exists, or use alternative

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const scripts = await prisma.script.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        versions: {
          orderBy: { version: 'desc' },
          take: 1
        }
      }
    });

    return NextResponse.json({ success: true, scripts });
  } catch (error) {
    console.error('Error fetching scripts:', error);
    return NextResponse.json(
      { success: false, error: '스크립트 목록을 불러오는데 실패했습니다.' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, description, category, osType, content } = body;

    if (!name || !content) {
      return NextResponse.json(
        { success: false, error: '이름과 내용은 필수 입력값입니다.' },
        { status: 400 }
      );
    }

    const script = await prisma.script.create({
      data: {
        name,
        description,
        category: category || 'SERVER_UNIX',
        osType: osType || 'LINUX',
        content,
        isActive: true,
        versions: {
          create: {
            version: 1,
            content,
            changeNote: 'Initial version',
            createdBy: 'Admin'
          }
        }
      },
    });

    return NextResponse.json({ success: true, script });
  } catch (error) {
    console.error('Error creating script:', error);
    return NextResponse.json(
      { success: false, error: '스크립트 생성 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
