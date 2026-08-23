// ============================================================
// 자산 유형별 진단 스크립트 다운로드 API
//
// 관리자 대시보드에서 등록한 ScriptCheckItem(보안 점검 항목)을
// 기반으로 실제 실행 가능한 진단 스크립트를 동적으로 생성하여
// 제공합니다.
//
// GET /api/scan/script?type=SERVER
//   - 해당 자산 유형의 진단 스크립트 파일을 다운로드
// GET /api/scan/script?type=SERVER&meta=true
//   - 스크립트 메타데이터만 반환 (파일 내용 제외)
// GET /api/scan/script?type=SERVER&distro=ubuntu
//   - 특정 리눅스 배포판용 스크립트 생성
// ============================================================

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import {
  generateScriptForAssetType,
  getAllScriptMeta,
  getSupportedDistros,
  LinuxDistro,
  getKisaScript,
  listKisaScripts,
} from '@/lib/services/script-generator';

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const type = searchParams.get('type') || 'SERVER';
  const metaOnly = searchParams.get('meta') === 'true';
  const allMeta = searchParams.get('all') === 'true';
  const distro = searchParams.get('distro') as LinuxDistro | null;
  const listDistros = searchParams.get('listDistros') === 'true';
  const kisa = searchParams.get('kisa') === 'true';
  const kisaDomain = searchParams.get('domain');

  // 지원 배포판 목록 조회
  if (listDistros) {
    return NextResponse.json({ distros: getSupportedDistros() });
  }

  // 모든 스크립트 메타데이터 조회
  if (allMeta) {
    const allScripts = await getAllScriptMeta();
    return NextResponse.json(allScripts);
  }

  // KISA 정적 스크립트 서빙 (디스크의 scripts/kisa-*.*)
  if (kisa) {
    if (!kisaDomain) {
      return NextResponse.json({ kisaScripts: listKisaScripts() });
    }
    const script = getKisaScript(kisaDomain);
    if (!script) {
      return NextResponse.json(
        { message: `KISA domain '${kisaDomain}' not found or script not on disk.` },
        { status: 404 },
      );
    }
    if (metaOnly) {
      const { content: _content, ...meta } = script;
      void _content;
      return NextResponse.json(meta);
    }
    return new NextResponse(script.content, {
      headers: {
        'Content-Type': script.contentType,
        'Content-Disposition': `attachment; filename="${script.fileName}"`,
        'X-Script-Domain': script.domain,
        'X-Script-Checksum-Sha256': script.checksumSha256,
        'X-Script-File-Size': String(script.fileSize),
        'X-Script-Label': encodeURIComponent(script.label),
      },
    });
  }

  // DB 기반 스크립트 동적 생성
  const script = await generateScriptForAssetType(type, distro || undefined);

  if (!script) {
    return NextResponse.json({
      message: `[${type}] 자산 유형에 대한 활성 스크립트가 없습니다. 관리자 대시보드에서 스크립트를 등록해주세요.`,
      fallback: true,
    }, { status: 404 });
  }

  // 메타데이터만 요청한 경우
  if (metaOnly) {
    return NextResponse.json({
      fileName: script.fileName,
      version: script.version,
      checksumSha256: script.checksumSha256,
      description: script.description,
      fileSize: script.fileSize,
      itemCount: script.itemCount,
      updatedAt: script.updatedAt,
    });
  }

  // 스크립트 파일 다운로드 응답
  const contentType = type === 'ENDPOINT' ? 'text/x-powershell' : 'text/x-sh';
  return new NextResponse(script.content, {
    headers: {
      'Content-Type': contentType,
      'Content-Disposition': `attachment; filename="${script.fileName}"`,
      'X-Script-Version': script.version,
      'X-Script-Checksum-Sha256': script.checksumSha256,
      'X-Script-Item-Count': String(script.itemCount),
      'X-Script-Description': encodeURIComponent(script.description),
    },
  });
}
