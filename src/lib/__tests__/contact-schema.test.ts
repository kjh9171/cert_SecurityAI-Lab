import {
  CONTACT_LIMITS,
  normalizeContactInput,
  validateContact,
  type ContactInput,
} from '../contact-schema';

const validInput: ContactInput = {
  company: 'CERT SecurityAI Lab',
  name: '홍길동',
  email: 'partner@example.com',
  message: '보안 진단 제휴를 제안드립니다.',
  consent: true,
  website: '',
};

describe('contact-schema', () => {
  it('accepts a complete submission', () => {
    expect(validateContact(validInput)).toEqual({});
  });

  it('rejects a malformed email', () => {
    expect(validateContact({ ...validInput, email: 'not-an-email' }).email).toBeDefined();
  });

  it('rejects a message shorter than 10 characters', () => {
    expect(validateContact({ ...validInput, message: '짧음' }).message).toBeDefined();
  });

  it('requires explicit consent', () => {
    expect(validateContact({ ...validInput, consent: false }).consent).toBeDefined();
  });

  it('rejects values over their limit', () => {
    const errors = validateContact({
      ...validInput,
      company: 'x'.repeat(CONTACT_LIMITS.company + 1),
      message: 'y'.repeat(CONTACT_LIMITS.message + 1),
    });
    expect(errors.company).toBeDefined();
    expect(errors.message).toBeDefined();
  });

  it('normalizes whitespace, casing and control characters', () => {
    const normalized = normalizeContactInput({
      company: '  CERT  ',
      name: ' Kim ',
      email: ' Partner@Example.COM ',
      message: ' 제휴 문의\u0000 ',
      consent: false,
      website: '',
    });

    expect(normalized).toEqual({
      company: 'CERT',
      name: 'Kim',
      email: 'partner@example.com',
      message: '제휴 문의',
      consent: false,
      website: '',
    });
  });
});
