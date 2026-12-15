/**
 * Strips control characters, angle brackets, and normalizes whitespace
 * to prevent injection or log-forging from user-supplied location strings.
 */
export function sanitizeTextInput(raw: string, maxLength = 120): string {
  return raw
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/**
 * Extracts a safe client identifier from request headers for rate limiting.
 */
export function getClientIdentifier(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    const firstIp = forwarded.split(',')[0]?.trim();
    if (firstIp) return firstIp;
  }
  return headers.get('x-real-ip')?.trim() || 'anonymous-local';
}

/**
 * Ensures external URLs stored or rendered in reports use only http/https schemes.
 */
export function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
