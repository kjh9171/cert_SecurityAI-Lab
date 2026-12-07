/**
 * Shared contact form contract used by both the drawer (client) and the
 * POST /api/contact handler (server). Keeping one validator avoids the classic
 * drift where the client accepts something the server rejects.
 *
 * No HTML is ever produced from user input here: values are stored as plain
 * text and rendered through React, which escapes them.
 */

export const CONTACT_LIMITS = {
  company: 80,
  name: 40,
  email: 120,
  message: 2000,
} as const;

export interface ContactInput {
  company: string;
  name: string;
  email: string;
  message: string;
  consent: boolean;
  /** Honeypot. Humans never see it; bots happily fill it in. */
  website: string;
}

export type ContactField = 'company' | 'name' | 'email' | 'message' | 'consent';
export type ContactErrors = Partial<Record<ContactField, string>>;

export const EMPTY_CONTACT_INPUT: ContactInput = {
  company: '',
  name: '',
  email: '',
  message: '',
  consent: false,
  website: '',
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Removes control characters (except newlines/tabs) without touching text. */
export function stripControlChars(value: string): string {
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
}

export function normalizeContactInput(raw: Partial<ContactInput>): ContactInput {
  return {
    company: stripControlChars(String(raw.company ?? '')).trim(),
    name: stripControlChars(String(raw.name ?? '')).trim(),
    email: stripControlChars(String(raw.email ?? '')).trim().toLowerCase(),
    message: stripControlChars(String(raw.message ?? '')).trim(),
    consent: raw.consent === true,
    website: stripControlChars(String(raw.website ?? '')).trim(),
  };
}

export function validateContact(input: ContactInput): ContactErrors {
  const errors: ContactErrors = {};

  if (!input.company) {
    errors.company = '회사명을 입력해주세요.';
  } else if (input.company.length > CONTACT_LIMITS.company) {
    errors.company = `회사명은 ${CONTACT_LIMITS.company}자 이내로 입력해주세요.`;
  }

  if (!input.name) {
    errors.name = '담당자명을 입력해주세요.';
  } else if (input.name.length > CONTACT_LIMITS.name) {
    errors.name = `담당자명은 ${CONTACT_LIMITS.name}자 이내로 입력해주세요.`;
  }

  if (!input.email) {
    errors.email = '이메일 주소를 입력해주세요.';
  } else if (input.email.length > CONTACT_LIMITS.email) {
    errors.email = `이메일은 ${CONTACT_LIMITS.email}자 이내로 입력해주세요.`;
  } else if (!EMAIL_PATTERN.test(input.email)) {
    errors.email = '올바른 이메일 주소를 입력해주세요.';
  }

  if (!input.message) {
    errors.message = '문의 내용을 입력해주세요.';
  } else if (input.message.length < 10) {
    errors.message = '문의 내용을 10자 이상 입력해주세요.';
  } else if (input.message.length > CONTACT_LIMITS.message) {
    errors.message = `문의 내용은 ${CONTACT_LIMITS.message}자 이내로 입력해주세요.`;
  }

  if (!input.consent) {
    errors.consent = '개인정보 수집·이용에 동의해주세요.';
  }

  return errors;
}
