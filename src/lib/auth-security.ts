/**
 * Security & Input Sanitization Utilities for MAVENA Auth System
 * Protects against XSS, Injection Attacks, Brute-Force, and Malicious Input.
 */

// Rate limiter storage key
const RATE_LIMIT_KEY = 'pwi_auth_rate_limit';

/**
 * Sanitize text inputs:
 * - Strips script tags, HTML tags, and event handlers
 * - Removes dangerous injection patterns (SQL/XSS/Command)
 * - Trims whitespace and enforces maximum length
 */
export function sanitizeInput(input: string, maxLength = 120): string {
  if (!input || typeof input !== 'string') return '';

  let sanitized = input
    // Remove control characters (ASCII 0-31 except space)
    .replace(/[\x00-\x1F\x7F]/g, '')
    // Remove <script ...> and </script>
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    // Strip common HTML tags
    .replace(/<[^>]+>/g, '')
    // Strip dangerous protocol and javascript: handlers
    .replace(/javascript:/gi, '')
    .replace(/data:\s*text\/html/gi, '')
    .replace(/on\w+\s*=/gi, '')
    // Strip SQL comment indicators
    .replace(/(--|;|\/\*|\*\/)/g, '')
    .trim();

  // Enforce max length
  if (sanitized.length > maxLength) {
    sanitized = sanitized.substring(0, maxLength);
  }

  return sanitized;
}

/**
 * Strict RFC-compatible email validation
 */
export function validateEmail(email: string): { isValid: boolean; error?: string } {
  const clean = email.trim();
  if (!clean) {
    return { isValid: false, error: 'Alamat email wajib diisi.' };
  }

  if (clean.length > 100) {
    return { isValid: false, error: 'Alamat email terlalu panjang (maksimal 100 karakter).' };
  }

  // Strict email regex pattern
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

  if (!emailRegex.test(clean)) {
    return { isValid: false, error: 'Format alamat email tidak valid (contoh: nama@email.com).' };
  }

  return { isValid: true };
}

/**
 * Password strength and security check
 */
export interface PasswordStrength {
  isValid: boolean;
  score: number; // 0 to 4
  label: 'Sangat Lemah' | 'Lemah' | 'Cukup' | 'Kuat' | 'Sangat Kuat';
  color: string;
  error?: string;
}

export function validatePassword(password: string, isRegister = false): PasswordStrength {
  if (!password) {
    return {
      isValid: false,
      score: 0,
      label: 'Sangat Lemah',
      color: 'bg-rose-500',
      error: 'Kata sandi wajib diisi.',
    };
  }

  // Prevent prototype pollution keywords
  if (password.includes('__proto__') || password.includes('constructor') || password.includes('prototype')) {
    return {
      isValid: false,
      score: 0,
      label: 'Sangat Lemah',
      color: 'bg-rose-500',
      error: 'Kata sandi mengandung karakter terlarang.',
    };
  }

  // Minimum length check
  const minLength = isRegister ? 6 : 4;
  if (password.length < minLength) {
    return {
      isValid: false,
      score: 1,
      label: 'Lemah',
      color: 'bg-amber-500',
      error: `Kata sandi minimal ${minLength} karakter.`,
    };
  }

  // Calculate strength score
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) score += 1;

  const strengthMap: Record<number, { label: PasswordStrength['label']; color: string }> = {
    0: { label: 'Sangat Lemah', color: 'bg-rose-500' },
    1: { label: 'Lemah', color: 'bg-rose-400' },
    2: { label: 'Cukup', color: 'bg-amber-400' },
    3: { label: 'Kuat', color: 'bg-emerald-400' },
    4: { label: 'Sangat Kuat', color: 'bg-emerald-500' },
  };

  const info = strengthMap[score] || strengthMap[1];

  return {
    isValid: true,
    score,
    label: info.label,
    color: info.color,
  };
}

/**
 * SHA-256 Password Hash (using Web Crypto API with safe fallback)
 */
export async function hashPassword(password: string): Promise<string> {
  if (typeof window !== 'undefined' && window.crypto && window.crypto.subtle) {
    try {
      const msgBuffer = new TextEncoder().encode(password + ':mavena-salt-2026');
      const hashBuffer = await window.crypto.subtle.digest('SHA-256', msgBuffer);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
    } catch {
      // Fallback below
    }
  }

  // Fallback safe string hash algorithm
  let hash = 0;
  const salted = password + ':mavena-salt-2026';
  for (let i = 0; i < salted.length; i++) {
    const char = salted.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return 'fallback_' + Math.abs(hash).toString(16);
}

/**
 * Anti-Brute-Force Rate Limiting (Client-Side Protection)
 */
export interface RateLimitStatus {
  isLocked: boolean;
  remainingSeconds: number;
  attemptsLeft: number;
}

export function checkRateLimit(maxAttempts = 5): RateLimitStatus {
  if (typeof window === 'undefined') {
    return { isLocked: false, remainingSeconds: 0, attemptsLeft: maxAttempts };
  }

  try {
    const raw = localStorage.getItem(RATE_LIMIT_KEY);
    if (!raw) {
      return { isLocked: false, remainingSeconds: 0, attemptsLeft: maxAttempts };
    }

    const record: { attempts: number; lockUntil: number } = JSON.parse(raw);
    const now = Date.now();

    if (record.lockUntil && now < record.lockUntil) {
      const remaining = Math.ceil((record.lockUntil - now) / 1000);
      return { isLocked: true, remainingSeconds: remaining, attemptsLeft: 0 };
    }

    // Reset lock if expired
    if (record.lockUntil && now >= record.lockUntil) {
      localStorage.removeItem(RATE_LIMIT_KEY);
      return { isLocked: false, remainingSeconds: 0, attemptsLeft: maxAttempts };
    }

    const attemptsLeft = Math.max(0, maxAttempts - record.attempts);
    return { isLocked: false, remainingSeconds: 0, attemptsLeft };
  } catch {
    return { isLocked: false, remainingSeconds: 0, attemptsLeft: maxAttempts };
  }
}

export function recordFailedAttempt(maxAttempts = 5, lockDurationSeconds = 60): RateLimitStatus {
  if (typeof window === 'undefined') {
    return { isLocked: false, remainingSeconds: 0, attemptsLeft: maxAttempts };
  }

  try {
    const raw = localStorage.getItem(RATE_LIMIT_KEY);
    const now = Date.now();
    const record: { attempts: number; lockUntil: number } = raw
      ? JSON.parse(raw)
      : { attempts: 0, lockUntil: 0 };

    record.attempts += 1;

    if (record.attempts >= maxAttempts) {
      record.lockUntil = now + lockDurationSeconds * 1000;
      localStorage.setItem(RATE_LIMIT_KEY, JSON.stringify(record));
      return { isLocked: true, remainingSeconds: lockDurationSeconds, attemptsLeft: 0 };
    }

    localStorage.setItem(RATE_LIMIT_KEY, JSON.stringify(record));
    return {
      isLocked: false,
      remainingSeconds: 0,
      attemptsLeft: Math.max(0, maxAttempts - record.attempts),
    };
  } catch {
    return { isLocked: false, remainingSeconds: 0, attemptsLeft: maxAttempts - 1 };
  }
}

export function resetRateLimit(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(RATE_LIMIT_KEY);
  } catch {
    // ignore
  }
}

/**
 * Validate and sanitize external/internal URLs to prevent javascript: or data: XSS injection (OWASP A03).
 */
export function sanitizeUrl(url: string, fallback = ''): string {
  if (!url || typeof url !== 'string') return fallback;
  const trimmed = url.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return fallback;
  } catch {
    return fallback;
  }
}

/**
 * Validate and sanitize media URLs including safe uploaded image/audio data URIs.
 */
export function sanitizeMediaSource(src: string, fallback = ''): string {
  if (!src || typeof src !== 'string') return fallback;
  const trimmed = src.trim();
  if (!trimmed) return fallback;
  if (
    /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed) ||
    /^data:audio\/(mpeg|mp3|wav|ogg|mp4|x-m4a|aac|webm);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)
  ) {
    return trimmed;
  }
  return sanitizeUrl(trimmed, fallback);
}

