export const VALIDATION = {
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  password: {
    minLength: 8,
    regex: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
  },
  ip: /^(\d{1,3}\.){3}\d{1,3}$/,
  domain: /^[a-zA-Z0-9][a-zA-Z0-9-]{1,61}[a-zA-Z0-9]\.[a-zA-Z]{2,}$/,
}

export function validateEmail(email: string): boolean {
  return VALIDATION.email.test(email)
}

export function validatePassword(password: string): { valid: boolean; message: string } {
  if (password.length < VALIDATION.password.minLength) {
    return { valid: false, message: `비밀번호는 최소 ${VALIDATION.password.minLength}자 이상이어야 합니다.` }
  }
  if (!VALIDATION.password.regex.test(password)) {
    return { valid: false, message: '대문자, 소문자, 숫자, 특수문자를 포함해야 합니다.' }
  }
  return { valid: true, message: '' }
}

export function validateTarget(target: string): boolean {
  return VALIDATION.ip.test(target) || VALIDATION.domain.test(target)
}
