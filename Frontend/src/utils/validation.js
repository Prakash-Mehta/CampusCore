// Shared email/phone validation rules, mirroring backend/src/main/java/com/campuscore/validation/ValidationPatterns.java
// Every form in the app should import from here instead of declaring its own regex,
// so the rules (and messages) stay identical everywhere an email or phone is collected.
//
// Scope: format only. We never check whether an email/phone actually exists or is reachable.

// General-purpose email format check (matches jakarta's @Email intent on the backend).
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Indian mobile number: 10 digits starting with 6-9, optional +91 prefix.
export const INDIAN_PHONE_REGEX = /^(\+91)?[6-9][0-9]{9}$/

// HTML `pattern` attribute strings (native browser validation, defense-in-depth).
export const PHONE_HTML_PATTERN = '^(\\+91)?[6-9][0-9]{9}$'
export const PHONE_HTML_PATTERN_OPTIONAL = '^$|^(\\+91)?[6-9][0-9]{9}$'

export const EMAIL_ERROR_MESSAGE = 'Please enter a valid email address'
export const PHONE_ERROR_MESSAGE =
  'Enter a valid 10-digit Indian mobile number starting with 6-9 (optionally prefixed with +91)'

export const isValidEmail = (value) => EMAIL_REGEX.test(String(value ?? '').trim())

// By default phone is required (non-blank). Pass { optional: true } for fields
// where a blank value is acceptable but any provided value must still be valid.
export const isValidPhone = (value, { optional = false } = {}) => {
  const trimmed = String(value ?? '').trim()
  if (!trimmed) return optional
  return INDIAN_PHONE_REGEX.test(trimmed)
}
