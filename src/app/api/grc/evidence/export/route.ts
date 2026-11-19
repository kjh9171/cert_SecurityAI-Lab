import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { meetsPlan } from '@/lib/plan-guard';
import { logActivity } from '@/lib/activity';
import { sendTelegramAlert } from '@/lib/telegram';
import { grcAuditPackagesTotal } from '@/lib/metrics';
import { resolveWorkspace, WorkspaceError } from '@/lib/grc/tenancy';
import { generateAuditPackage, type EvidenceAttachment, type AuditControlRow } from '@/lib/grc/evidence/audit-package';
import { readFile, stat } from 'fs/promises';
import path from 'path';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 120;

const MAX_FILE_BYTES = 20 * 1024 * 1024; // 파일당 20MB
const MAX_TOTAL_ATTACH_BYTES = 60 * 1024 * 1024; // 총 60MB

function uploadBaseDir(): string {
  return process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads', 'evidence');
}

/** private upload URL → 디스크 경로 해석 (경로 탈출 방지) */
function resolveEvidencePath(filePath: string): string | null {
  const marker = '/api/uploads/evidence/';
  const idx = filePath.indexOf(marker);
  if (idx === -1) return null;
  const rel = filePath.slice(idx + marker.length);
  const segments = rel.split('/').filter(Boolean);
  if (segments.length !== 3) return null;
  for (const seg of segments) {
    if (seg === '..' || seg.includes('\\') || seg.includes('\0')) return null;
  }
  const full = path.resolve(uploadBaseDir(), ...segments);
  if (!full.startsWith(path.resolve(uploadBaseDir()) + path.sep)) return null;
  return full;
}

/**
 * GET /api/grc/evidence/export?year=2026&organizationId=
 * 심사 증적 패키지(ZIP) 생성 — Enterprise(Audit Pack) 전용.
 * 컨트롤 코드별 폴더 + 목차 CSV + 요약 MD + Evidence 실파일 첨부 + SHA-256 영수증.
 */
export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  if (!meetsPlan(session.user.plan, 'ENTERPRISE')) {
    return NextResponse.json(
      { message: '심사 증적 패키징은 Enterprise/Audit Pack 플랜에서만 이용 가능합니다.', upgrade: true },
      { status: 403 },
    );
  }

  const { searchParams } = new URL(req.url);
  const year = Number(searchParams.get('year') ?? new Date().getFullYear());
  if (!Number.isInteger(year) || year < 2000 || year > 2100) {
    return NextResponse.json({ message: 'year는 2000~2100 사이여야 합니다.' }, { status: 400 });
  }
  const organizationId = searchParams.get('organizationId') ?? undefined;

  let workspace;
  try {
    workspace = await resolveWorkspace(session.user.id, { organizationId });
  } catch (error) {
    if (error instanceof WorkspaceError) {
      return NextResponse.json({ message: error.message }, { status: 403 });
    }
    throw error;
  }

  // 대상 사용자 집합: 조직이면 조직 멤버 전체, 아니면 본인
  let targetUserIds = [session.user.id];
  let workspaceName = '개인 워크스페이스';
  if (workspace.organizationId) {
    const members = await prisma.organizationMember.findMany({
      where: { organizationId: workspace.organizationId },
      select: { userId: true },
    });
    targetUserIds = members.map((m) => m.userId);
    workspaceName = workspace.organizationName ?? `조직 ${workspace.organizationId}`;
  }

  // GAP 분석 결과 (year 기준) — 통제항목 마스터와 조인
  const [controls, gaps] = await Promise.all([
    prisma.iSMSControl.findMany({ orderBy: [{ order: 'asc' }] }),
    prisma.gapAnalysis.findMany({
      where: workspace.organizationId
        ? { year, OR: [{ organizationId: workspace.organizationId }, { userId: { in: targetUserIds } }] }
        : { userId: { in: targetUserIds }, year },
    }),
  ]);
  const gapByControl = new Map(gaps.map((g) => [g.complianceItemId, g]));

  const rows: AuditControlRow[] = controls.map((c) => {
    const gap = gapByControl.get(c.id);
    return {
      controlCode: c.code,
      domain: c.domain,
      area: c.area,
      title: c.title,
      status: gap?.status ?? 'NOT_ASSESSED',
      score: gap?.score ?? 0,
      operationStatus: gap?.operationStatus ?? null,
      remediation: gap?.remediation ?? null,
      updatedAt: gap?.updatedAt ?? null,
    };
  });

  // Evidence 실파일 로딩 (매핑된 컨트롤 폴더에 첨부)
  const evidences = await prisma.evidence.findMany({
    where: workspace.organizationId
      ? { organizationId: workspace.organizationId }
      : { userId: session.user.id, organizationId: null },
    orderBy: { createdAt: 'asc' },
    take: 200,
  });

  const attachments: EvidenceAttachment[] = [];
  const missing: string[] = [];
  let totalBytes = 0;
  for (const ev of evidences) {
    if (!ev.filePath) continue;
    const fullPath = resolveEvidencePath(ev.filePath);
    if (!fullPath) {
      missing.push(`${ev.title} — filePath 형식 오류`);
      continue;
    }
    try {
      const info = await stat(fullPath);
      if (info.size > MAX_FILE_BYTES) {
        missing.push(`${ev.title} — 파일 크기 초과(20MB)로 제외`);
        continue;
      }
      if (totalBytes + info.size > MAX_TOTAL_ATTACH_BYTES) {
        missing.push(`${ev.title} — 패키지 총 용량(60MB) 초과로 제외`);
        continue;
      }
      const buffer = await readFile(fullPath);
      totalBytes += buffer.length;
      const fileName = path.basename(fullPath);
      for (const code of ev.mappedControlCodes) {
        attachments.push({ controlCode: code, fileName, buffer });
      }
    } catch {
      missing.push(`${ev.title} — 파일을 찾을 수 없음 (${ev.filePath})`);
    }
  }

  const pkg = await generateAuditPackage({
    year,
    workspaceName,
    generatedByName: session.user.name ?? null,
    rows,
    attachments,
    missing,
  });

  const sha256 = pkg.sha256;
  await logActivity({
    userId: session.user.id,
    type: 'REPORT_CREATE',
    action: '심사 증적 패키지 생성',
    target: `workspace=${workspace.organizationId ?? 'PERSONAL'} year=${year} controls=${pkg.controlCount} attachments=${pkg.attachmentCount} missing=${missing.length} sha256=${sha256.slice(0, 16)}…`,
  }).catch(() => {});

  // Telegram 감사 알림 (설정된 경우에만, best-effort) — PII 제외
  sendTelegramAlert(
    [
      '<b>심사 증적 패키지 생성</b>',
      `• 연도: ${year}`,
      `• 워크스페이스: ${workspace.organizationId ? '조직' : '개인'}`,
      `• 통제항목: ${pkg.controlCount}개 · 첨부: ${pkg.attachmentCount}건 · 누락: ${missing.length}건`,
      `• SHA-256: ${sha256.slice(0, 32)}…`,
    ].join('\n'),
  ).catch(() => {});

  grcAuditPackagesTotal.inc();

  const headers: Record<string, string> = {
    'Content-Type': 'application/zip',
    'Content-Disposition': `attachment; filename="${pkg.filename}"`,
    'Content-Length': String(pkg.buffer.length),
    'X-Package-Sha256': sha256,
    'X-Package-Control-Count': String(pkg.controlCount),
    'X-Package-Attachment-Count': String(pkg.attachmentCount),
    'X-Package-Missing-Count': String(missing.length),
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'private, no-store',
  };

  return new Response(new Uint8Array(pkg.buffer), { headers });
}
