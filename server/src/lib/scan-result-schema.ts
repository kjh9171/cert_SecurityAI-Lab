import { z } from 'zod';

/**
 * 진단 스크립트 표준 JSON 스키마.
 * 업로드 파일은 이 스키마를 통과해야만 저장/반영된다.
 */
export const scanMetaSchema = z
  .object({
    hostname: z.string().trim().min(1).max(253),
    ip: z.string().trim().max(64).optional().default(''),
    os: z.string().trim().max(255).optional().default(''),
    scanned_at: z.string().trim().max(64).optional(),
    script_version: z.string().trim().max(64).optional(),
  })
  .strict();

export const scanResultItemSchema = z
  .object({
    code: z
      .string()
      .trim()
      .regex(/^[A-Z]{1,4}-\d{2,3}$/, '진단 코드는 U-01 또는 K-01 형식이어야 합니다.'),
    category: z.string().trim().min(1).max(100),
    title: z.string().trim().min(1).max(300),
    severity: z.enum(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']),
    status: z.enum(['VULNERABLE', 'SAFE', 'MANUAL']),
    evidence: z.string().max(50_000).optional().default(''),
    remediation: z.string().max(5_000).optional().default(''),
  })
  .strict();

export const scanResultSchema = z
  .object({
    meta: scanMetaSchema,
    results: z.array(scanResultItemSchema).min(1).max(500),
  })
  .strict();

export type ScanResultPayload = z.infer<typeof scanResultSchema>;

/** 렌더링 전에 제어문자를 제거한다. HTML 이스케이프는 출력 측(React/보고서)에서 강제한다. */
export function stripControlChars(value: string): string {
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
}
