// ── Utilidades de validación y sanitización ──────────────────

export function sanitize(str) {
  if (typeof str !== 'string') return '';
  return str
    .trim()
    .replace(/<script[^>]*>.*?<\/script>/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+\s*=/gi, '')
    .slice(0, 500);
}

export function sanitizeNum(val, min = 0, max = 999) {
  const n = parseInt(val, 10);
  if (isNaN(n)) return min;
  return Math.max(min, Math.min(max, n));
}

export function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((email || '').trim());
}

export function validatePassword(password) {
  return typeof password === 'string' && password.length >= 6;
}
