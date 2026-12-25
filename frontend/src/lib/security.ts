/**
 * Frontend input security utilities mirroring backend InputSecurityValidator.cs.
 * Blocks XSS, script injection, and basic SQL injection patterns before sending to server.
 */

const DANGEROUS_PATTERNS =
  /<\s*script\b|<\s*\/\s*script\s*>|javascript\s*:|vbscript\s*:|on\w+\s*=|<\s*iframe\b|<\s*object\b|<\s*embed\b|<\s*svg\b[^>]*on\w+|expression\s*\(|document\s*\.\s*cookie|window\s*\.\s*location|eval\s*\(|<\s*img\b[^>]*onerror|(\bUNION\b\s+\bSELECT\b|\bDROP\b\s+\bTABLE\b|;\s*DELETE\s+FROM\b)/i

const EMAIL_REGEX = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/
const PHONE_REGEX = /^\+?[0-9\s\-()]{8,20}$/

export function containsDangerousInput(value: string): boolean {
  if (!value) return false
  return DANGEROUS_PATTERNS.test(value)
}

export function sanitizeInput(value: string, maxLength = 500): string {
  if (!value) return ''
  return value.trim().replace(/[<>]/g, '').slice(0, maxLength)
}

export function validateSafeText(
  value: string,
  fieldLabel: string,
  minLength = 0,
  maxLength = 500
): string | null {
  if (containsDangerousInput(value)) {
    return `تم اكتشاف مدخلات غير آمنة (XSS/Script) في حقل ${fieldLabel}`
  }
  const trimmed = value.trim()
  if (minLength > 0 && trimmed.length < minLength) {
    return `${fieldLabel} يجب أن يحتوي على ${minLength} أحرف على الأقل`
  }
  if (trimmed.length > maxLength) {
    return `${fieldLabel} يجب ألا يتجاوز ${maxLength} حرفاً`
  }
  return null
}

export function validateEmail(email: string): string | null {
  if (!email.trim()) return 'البريد الإلكتروني مطلوب'
  if (containsDangerousInput(email)) return 'تم اكتشاف أحرف غير آمنة في البريد الإلكتروني'
  if (!EMAIL_REGEX.test(email.trim())) return 'يرجى إدخال بريد إلكتروني صحيح'
  return null
}

export function validatePassword(password: string, isRegistration = false): string | null {
  if (!password) return 'كلمة المرور مطلوبة'
  if (isRegistration) {
    if (password.length < 8) return 'كلمة المرور يجب أن تكون 8 أحرف على الأقل'
    if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
      return 'كلمة المرور يجب أن تحتوي على حرف كبير وحرف صغير ورقم'
    }
  } else if (password.length < 6) {
    return 'كلمة المرور قصيرة جداً'
  }
  return null
}

export function validatePhone(phone: string): string | null {
  if (!phone.trim()) return 'رقم الهاتف مطلوب'
  if (containsDangerousInput(phone)) return 'تم اكتشاف أحرف غير آمنة في رقم الهاتف'
  if (!PHONE_REGEX.test(phone.trim())) return 'يرجى إدخال رقم هاتف صحيح (مثال: +905551234567)'
  return null
}
