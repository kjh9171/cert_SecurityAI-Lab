import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { createHash } from 'crypto';
import { readFileSync } from 'fs';
import { join } from 'path';

const SCRIPT_VERSION = '2.1.0';

interface ScriptInfo {
  file: string;
  contentType: string;
  osVersions: string;
  description: string;
}

const SCRIPT_MAP: Record<string, ScriptInfo> = {
  SERVER: {
    file: 'secuaudit-server.sh',
    contentType: 'text/x-sh',
    osVersions: 'RHEL 7/8/9, CentOS 7/8, Ubuntu 20.04/22.04, Debian 11/12',
    description: 'Linux 서버 종합 보안 진단',
  },
  NETWORK: {
    file: 'secuaudit-network.sh',
    contentType: 'text/x-sh',
    osVersions: 'RHEL 7/8/9, CentOS 7/8, Ubuntu 20.04/22.04',
    description: '네트워크 장비 보안 진단',
  },
  DATABASE: {
    file: 'secuaudit-database.sh',
    contentType: 'text/x-sh',
    osVersions: 'RHEL 7/8/9, CentOS 7/8, Ubuntu 20.04/22.04',
    description: '데이터베이스 서버 보안 진단',
  },
  WEB: {
    file: 'secuaudit-web.sh',
    contentType: 'text/x-sh',
    osVersions: 'RHEL 7/8/9, CentOS 7/8, Ubuntu 20.04/22.04, Debian 11/12',
    description: '웹 서버 보안 진단',
  },
  CLOUD: {
    file: 'secuaudit-cloud.sh',
    contentType: 'text/x-sh',
    osVersions: 'RHEL 8/9, Ubuntu 22.04',
    description: '클라우드 인스턴스 보안 진단',
  },
  ENDPOINT: {
    file: 'secuaudit-endpoint.sh',
    contentType: 'text/x-sh',
    osVersions: 'RHEL 7/8/9, CentOS 7/8, Ubuntu 20.04/22.04',
    description: '엔드포인트 보안 진단',
  },
  LINUX: {
    file: 'secuaudit_linux_v2.sh',
    contentType: 'text/x-sh',
    osVersions: 'RHEL 6/7/8/9, CentOS 7/8, Ubuntu 18.04/20.04/22.04, Debian 10/11/12, Amazon Linux 2/2023',
    description: 'KISA 기반 Linux 통합 보안 진단 v2',
  },
  WINDOWS: {
    file: 'secuaudit_windows_v2.ps1',
    contentType: 'text/x-powershell',
    osVersions: 'Windows Server 2016/2019/2022, Windows 10/11',
    description: 'KISA 기반 Windows 보안 진단 v2',
  },
};

function computeSha256(content: string): string {
  return createHash('sha256').update(content, 'utf-8').digest('hex');
}

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const type = searchParams.get('type') || 'SERVER';
  const metaOnly = searchParams.get('meta') === 'true';

  const scriptInfo = SCRIPT_MAP[type] || SCRIPT_MAP.SERVER;

  const isNewScript = type === 'LINUX' || type === 'WINDOWS';
  const scriptDir = isNewScript ? 'public/scripts' : 'scripts';
  const scriptPath = join(process.cwd(), scriptDir, scriptInfo.file);

  try {
    const scriptContent = readFileSync(scriptPath, 'utf-8');
    const checksum = computeSha256(scriptContent);

    await prisma.scanScript.create({
      data: {
        userId: session.user.id,
        assetType: type,
        version: SCRIPT_VERSION,
        fileName: scriptInfo.file,
        downloaded: true,
      },
    });

    if (metaOnly) {
      return NextResponse.json({
        fileName: scriptInfo.file,
        version: SCRIPT_VERSION,
        checksumSha256: checksum,
        contentType: scriptInfo.contentType,
        osVersions: scriptInfo.osVersions,
        description: scriptInfo.description,
        fileSize: Buffer.byteLength(scriptContent, 'utf-8'),
      });
    }

    return new NextResponse(scriptContent, {
      headers: {
        'Content-Type': scriptInfo.contentType,
        'Content-Disposition': `attachment; filename="${scriptInfo.file}"`,
        'X-Script-Version': SCRIPT_VERSION,
        'X-Script-Checksum-Sha256': checksum,
        'X-Script-OS-Versions': scriptInfo.osVersions,
      },
    });
  } catch {
    return NextResponse.json({ message: '스크립트 파일을 찾을 수 없습니다.' }, { status: 404 });
  }
}
