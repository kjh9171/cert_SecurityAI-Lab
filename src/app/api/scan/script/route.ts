import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { readFileSync } from 'fs';
import { join } from 'path';

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const type = searchParams.get('type');

  let fileName: string;
  let contentType: string;
  let scriptPath: string;

  if (type === 'python') {
    fileName = 'secuaudit-scan.py';
    contentType = 'text/x-python';
    scriptPath = join(process.cwd(), 'scripts', 'secuaudit-scan.py');
  } else {
    fileName = 'secuaudit-scan.sh';
    contentType = 'text/x-sh';
    scriptPath = join(process.cwd(), 'scripts', 'secuaudit-scan.sh');
  }

  try {
    const scriptContent = readFileSync(scriptPath, 'utf-8');

    await prisma.scanScript.create({
      data: {
        userId: session.user.id,
        version: '1.0',
        fileName: fileName,
        downloaded: true,
      },
    });

    return new NextResponse(scriptContent, {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="${fileName}"`,
      },
    });
  } catch {
    return NextResponse.json({ message: '스크립트 파일을 찾을 수 없습니다.' }, { status: 404 });
  }
}
