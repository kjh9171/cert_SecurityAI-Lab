import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { readFileSync } from 'fs';
import { join } from 'path';

const SCRIPT_MAP: Record<string, { file: string; contentType: string }> = {
  // Legacy scripts (scripts/ directory)
  SERVER: { file: 'secuaudit-server.sh', contentType: 'text/x-sh' },
  NETWORK: { file: 'secuaudit-network.sh', contentType: 'text/x-sh' },
  DATABASE: { file: 'secuaudit-database.sh', contentType: 'text/x-sh' },
  WEB: { file: 'secuaudit-web.sh', contentType: 'text/x-sh' },
  CLOUD: { file: 'secuaudit-cloud.sh', contentType: 'text/x-sh' },
  ENDPOINT: { file: 'secuaudit-endpoint.sh', contentType: 'text/x-sh' },
  // New KISA-compliant scripts (public/scripts/ directory)
  LINUX: { file: 'secuaudit_linux_v2.sh', contentType: 'text/x-sh' },
  WINDOWS: { file: 'secuaudit_windows_v2.ps1', contentType: 'text/x-powershell' },
};

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const type = searchParams.get('type') || 'SERVER';

  const scriptInfo = SCRIPT_MAP[type] || SCRIPT_MAP.SERVER;

  // New KISA scripts are in public/scripts/, legacy scripts are in scripts/
  const isNewScript = type === 'LINUX' || type === 'WINDOWS';
  const scriptDir = isNewScript ? 'public/scripts' : 'scripts';
  const scriptPath = join(process.cwd(), scriptDir, scriptInfo.file);

  try {
    const scriptContent = readFileSync(scriptPath, 'utf-8');

    await prisma.scanScript.create({
      data: {
        userId: session.user.id,
        assetType: type,
        version: '1.0',
        fileName: scriptInfo.file,
        downloaded: true,
      },
    });

    return new NextResponse(scriptContent, {
      headers: {
        'Content-Type': scriptInfo.contentType,
        'Content-Disposition': `attachment; filename="${scriptInfo.file}"`,
      },
    });
  } catch {
    return NextResponse.json({ message: '스크립트 파일을 찾을 수 없습니다.' }, { status: 404 });
  }
}
