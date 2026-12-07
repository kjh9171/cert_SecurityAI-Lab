import { del, get, put } from '@vercel/blob';
import * as fs from 'fs/promises';
import * as path from 'path';

/**
 * 증적자료(private) 저장소 추상화.
 *
 * - Vercel: `EVIDENCE_BLOB_READ_WRITE_TOKEN`(권장, private Blob store) 또는
 *   `BLOB_READ_WRITE_TOKEN` 이 설정되면 Vercel Blob 에 저장한다.
 * - 그 외(로컬/Docker): `UPLOAD_DIR`(기본 ./uploads/evidence) 아래 파일 시스템에 저장한다.
 *
 * URL 형식(`/api/uploads/evidence/{userId}/{recordId}/{fileName}`)은 두 방식에서 동일하게
 * 유지되므로 DB에 저장된 기존 경로도 그대로 사용할 수 있다.
 */

const UPLOAD_URL_PREFIX = '/api/uploads/evidence';
const LEGACY_URL_PREFIX = '/uploads/evidence';
const BLOB_PREFIX = 'evidence';

export const EXT_MIME: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.pdf': 'application/pdf',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

export interface EvidenceRef {
  userId: string;
  recordId: string;
  fileName: string;
}

export interface StoredEvidenceFile {
  data: Buffer;
  contentType: string;
  size: number;
}

function blobToken(): string | undefined {
  return process.env.EVIDENCE_BLOB_READ_WRITE_TOKEN || process.env.BLOB_READ_WRITE_TOKEN;
}

/** 'blob' | 'filesystem' */
export function evidenceStorageMode(): 'blob' | 'filesystem' {
  return blobToken() ? 'blob' : 'filesystem';
}

export function evidenceBasePath(): string {
  return process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads', 'evidence');
}

function isSafeSegment(segment: string): boolean {
  return Boolean(segment)
    && segment !== '.'
    && segment !== '..'
    && !segment.includes('/')
    && !segment.includes('\\')
    && !segment.includes('\0');
}

function assertSafeRef(ref: EvidenceRef): void {
  if (![ref.userId, ref.recordId, ref.fileName].every(isSafeSegment)) {
    throw new Error('Invalid evidence path');
  }
}

function resolveFsPath(ref: EvidenceRef): string {
  assertSafeRef(ref);
  const base = path.resolve(evidenceBasePath());
  const full = path.resolve(base, ref.userId, ref.recordId, ref.fileName);
  if (!full.startsWith(base + path.sep)) {
    throw new Error('Invalid evidence path');
  }
  return full;
}

function blobPathname(ref: EvidenceRef): string {
  assertSafeRef(ref);
  return `${BLOB_PREFIX}/${ref.userId}/${ref.recordId}/${ref.fileName}`;
}

export function evidenceUrl(ref: EvidenceRef): string {
  assertSafeRef(ref);
  return `${UPLOAD_URL_PREFIX}/${ref.userId}/${ref.recordId}/${ref.fileName}`;
}

/** `/api/uploads/evidence/...` (또는 레거시 `/uploads/evidence/...`) → 저장소 참조 */
export function parseEvidenceUrl(rawUrl: string): EvidenceRef | null {
  let p = rawUrl.split('?')[0];
  if (p.startsWith(UPLOAD_URL_PREFIX + '/')) p = p.slice(UPLOAD_URL_PREFIX.length + 1);
  else if (p.startsWith(LEGACY_URL_PREFIX + '/')) p = p.slice(LEGACY_URL_PREFIX.length + 1);
  else return null;

  const segments = p.split('/').filter(Boolean);
  if (segments.length !== 3) return null;
  const [userId, recordId, fileName] = segments;
  if (![userId, recordId, fileName].every(isSafeSegment)) return null;
  return { userId, recordId, fileName };
}

function contentTypeFor(fileName: string): string {
  return EXT_MIME[path.extname(fileName).toLowerCase()] ?? 'application/octet-stream';
}

export async function saveEvidenceFile(
  ref: EvidenceRef,
  data: Buffer,
  contentType?: string,
): Promise<void> {
  const token = blobToken();
  if (token) {
    await put(blobPathname(ref), data, {
      access: 'private',
      contentType: contentType || contentTypeFor(ref.fileName),
      addRandomSuffix: false,
      token,
    });
    return;
  }

  const filePath = resolveFsPath(ref);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, data);
}

export async function readEvidenceFile(ref: EvidenceRef): Promise<StoredEvidenceFile | null> {
  const token = blobToken();
  if (token) {
    const result = await get(blobPathname(ref), { access: 'private', token });
    if (!result) return null;
    const data = Buffer.from(await new Response(result.stream).arrayBuffer());
    return {
      data,
      contentType: result.blob.contentType || contentTypeFor(ref.fileName),
      size: data.length,
    };
  }

  try {
    const data = await fs.readFile(resolveFsPath(ref));
    return { data, contentType: contentTypeFor(ref.fileName), size: data.length };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
}

export async function deleteEvidenceFile(ref: EvidenceRef): Promise<void> {
  const token = blobToken();
  if (token) {
    try {
      await del(blobPathname(ref), { token });
    } catch (error) {
      // 이미 삭제되었거나 없는 파일은 무시한다.
      console.warn('[Evidence Storage] Blob delete skipped:', error instanceof Error ? error.message : error);
    }
    return;
  }

  try {
    await fs.unlink(resolveFsPath(ref));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      console.warn('[Evidence Storage] File delete skipped:', error instanceof Error ? error.message : error);
    }
  }
}
