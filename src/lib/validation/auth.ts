import type { Language, UserRole } from '../../types/kisansetu.ts';

const VALID_ROLES: ReadonlySet<UserRole> = new Set(['farmer', 'buyer', 'storage_owner']);
const VALID_LANGS: ReadonlySet<Language> = new Set(['en', 'hi']);

export function sanitizeText(input: unknown, maxLen = 100): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 160;
}

export function validateRole(role: unknown): UserRole {
  if (typeof role === 'string' && VALID_ROLES.has(role as UserRole)) {
    return role as UserRole;
  }
  return 'farmer';
}

export function validateLanguage(lang: unknown): Language {
  if (typeof lang === 'string' && VALID_LANGS.has(lang as Language)) {
    return lang as Language;
  }
  return 'en';
}

export interface SignUpValidationResult {
  valid: boolean;
  error?: string;
  sanitized?: {
    email: string;
    password: string;
    fullName: string;
    district: string;
    role: UserRole;
    preferredLanguage: Language;
  };
}

export function validateSignUpInput(payload: Record<string, unknown>): SignUpValidationResult {
  const email = sanitizeText(payload.email, 160).toLowerCase();
  const password = typeof payload.password === 'string' ? payload.password : '';
  const fullName = sanitizeText(payload.fullName, 100);
  const district = sanitizeText(payload.district, 80);
  const role = validateRole(payload.role);
  const preferredLanguage = validateLanguage(payload.preferredLanguage);

  if (!isValidEmail(email)) {
    return { valid: false, error: 'Please enter a valid email address.' };
  }
  if (password.length < 8) {
    return { valid: false, error: 'Password must be at least 8 characters long.' };
  }
  if (fullName.length < 2) {
    return { valid: false, error: 'Full name must be at least 2 characters.' };
  }
  if (district.length < 2) {
    return { valid: false, error: 'Please select or enter a valid district.' };
  }

  return {
    valid: true,
    sanitized: { email, password, fullName, district, role, preferredLanguage },
  };
}

export function validateSignInInput(payload: Record<string, unknown>) {
  const email = sanitizeText(payload.email, 160).toLowerCase();
  const password = typeof payload.password === 'string' ? payload.password : '';

  if (!isValidEmail(email)) {
    return { valid: false as const, error: 'Please enter a valid email address.' };
  }
  if (password.length < 6) {
    return { valid: false as const, error: 'Password is required.' };
  }

  return {
    valid: true as const,
    sanitized: { email, password },
  };
}
