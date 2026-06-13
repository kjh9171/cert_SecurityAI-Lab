// ============================================================
// TDD: KISA 정적 스크립트 로더 테스트
// 대상: src/lib/services/script-generator.ts
//
// 시나리오:
//   S1: getKisaScript('server-linux') → 실제 디스크 파일 내용 + SHA256 반환
//   S2: getKisaScript('does-not-exist') → null 반환
//   S3: listKisaScripts() → 디스크에 존재하는 KISA 도메인만 메타 반환
//   S4: KISA_DOMAINS 상수에 7개 도메인 정의 (server-linux, server-windows,
//       network, database, cloud, web, pc)
//   S5: 도메인별 올바른 파일 확장자 (.sh for bash, .ps1 for windows)
// ============================================================

import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { createHash } from 'crypto';
import {
  getKisaScript,
  listKisaScripts,
  KISA_DOMAINS,
} from './script-generator';

const SCRIPTS_DIR = join(process.cwd(), 'scripts');

describe('KISA static script loader', () => {
  // ============================================================
  // S1: getKisaScript reads existing kisa-server-linux.sh
  // ============================================================
  describe('S1: getKisaScript("server-linux")', () => {
    test('returns non-null result for existing server-linux script', () => {
      const result = getKisaScript('server-linux');
      expect(result).not.toBeNull();
      expect(result).toBeDefined();
    });

    test('returns correct fileName and contentType', () => {
      const result = getKisaScript('server-linux');
      expect(result?.fileName).toBe('kisa-server-linux.sh');
      expect(result?.contentType).toBe('text/x-sh');
    });

    test('returns content with shebang and at least one KISA-SVR control code', () => {
      const result = getKisaScript('server-linux');
      expect(result?.content).toContain('#!/bin/bash');
      expect(result?.content).toMatch(/KISA-SVR-\d+/);
    });

    test('computes correct SHA256 checksum (parity with direct file read)', () => {
      const result = getKisaScript('server-linux');
      const filePath = join(SCRIPTS_DIR, 'kisa-server-linux.sh');
      const raw = readFileSync(filePath, 'utf-8');
      const expectedHash = createHash('sha256').update(raw, 'utf-8').digest('hex');
      expect(result?.checksumSha256).toBe(expectedHash);
    });

    test('reports positive fileSize and contentSize matching each other', () => {
      const result = getKisaScript('server-linux');
      expect(result?.fileSize).toBeGreaterThan(1000);
      expect(result?.contentSize).toBe(result?.content.length);
    });
  });

  // ============================================================
  // S2: getKisaScript returns null for missing/invalid domain
  // ============================================================
  describe('S2: getKisaScript invalid domain', () => {
    test('returns null for unknown domain identifier', () => {
      const result = getKisaScript('does-not-exist' as string);
      expect(result).toBeNull();
    });

    test('returns null for empty string', () => {
      const result = getKisaScript('' as string);
      expect(result).toBeNull();
    });

    test('returns null for valid domain id whose file is not on disk', () => {
      // 'web' is a valid KISA_DOMAINS entry, but if the file isn't written yet, must be null
      // We do not assert web IS null (it may arrive later); only that if file is absent, result is null
      const filePath = join(SCRIPTS_DIR, 'kisa-web.sh');
      if (!existsSync(filePath)) {
        const result = getKisaScript('web');
        expect(result).toBeNull();
      }
    });
  });

  // ============================================================
  // S3: listKisaScripts only includes domains with files on disk
  // ============================================================
  describe('S3: listKisaScripts()', () => {
    test('returns an array', () => {
      const result = listKisaScripts();
      expect(Array.isArray(result)).toBe(true);
    });

    test('every entry has domain + fileName + contentType + contentSize', () => {
      const result = listKisaScripts();
      for (const entry of result) {
        expect(entry.domain).toMatch(/^[a-z-]+$/);
        expect(entry.fileName).toMatch(/^kisa-[a-z-]+\.(sh|ps1)$/);
        expect(entry.contentType).toMatch(/^text\//);
        expect(entry.contentSize).toBeGreaterThan(0);
      }
    });

    test('every entry corresponds to a real file on disk', () => {
      const result = listKisaScripts();
      for (const entry of result) {
        const filePath = join(SCRIPTS_DIR, entry.fileName);
        expect(existsSync(filePath)).toBe(true);
      }
    });

    test('includes at least the server-linux domain (already exists)', () => {
      const result = listKisaScripts();
      expect(result.some(e => e.domain === 'server-linux')).toBe(true);
    });
  });

  // ============================================================
  // S4: KISA_DOMAINS constant has 7 entries covering all required asset types
  // ============================================================
  describe('S4: KISA_DOMAINS constant', () => {
    test('contains exactly 7 KISA domains', () => {
      expect(KISA_DOMAINS).toHaveLength(7);
    });

    test('contains the canonical KISA asset types', () => {
      const ids = KISA_DOMAINS.map(d => d.id);
      expect(ids).toEqual(
        expect.arrayContaining([
          'server-linux',
          'server-windows',
          'network',
          'database',
          'cloud',
          'web',
          'pc',
        ]),
      );
    });
  });

  // ============================================================
  // S5: Per-domain file extension correctness
  // ============================================================
  describe('S5: domain -> file extension', () => {
    test('server-windows uses .ps1, all others use .sh', () => {
      const winEntry = KISA_DOMAINS.find(d => d.id === 'server-windows');
      const others = KISA_DOMAINS.filter(d => d.id !== 'server-windows');

      expect(winEntry?.fileName.endsWith('.ps1')).toBe(true);
      for (const o of others) {
        expect(o.fileName.endsWith('.sh')).toBe(true);
      }
    });

    test('contentType is text/x-powershell for windows, text/x-sh for others', () => {
      const winEntry = KISA_DOMAINS.find(d => d.id === 'server-windows');
      const others = KISA_DOMAINS.filter(d => d.id !== 'server-windows');

      expect(winEntry?.contentType).toBe('text/x-powershell');
      for (const o of others) {
        expect(o.contentType).toBe('text/x-sh');
      }
    });
  });
});
