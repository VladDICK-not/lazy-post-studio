import { createHmac, timingSafeEqual } from 'crypto';
import { cookies } from 'next/headers';

const SESSION_COOKIE_NAME = 'cps_session';

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/**
 * Validates whether the provided password matches the ADMIN_PASSWORD.
 * Fails closed when ADMIN_PASSWORD is not configured.
 */
export function verifyAdminPassword(password: string): boolean {
  const masterPassword = process.env.ADMIN_PASSWORD;
  if (!masterPassword) {
    console.error('[Auth] ADMIN_PASSWORD is not configured');
    return false;
  }
  return safeEqual(password, masterPassword);
}

/**
 * Derives a deterministic HMAC-SHA256 session token from ADMIN_PASSWORD.
 */
export function getSessionToken(): string {
  const masterPassword = process.env.ADMIN_PASSWORD;
  if (!masterPassword) {
    throw new Error('ADMIN_PASSWORD is not configured');
  }
  return createHmac('sha256', masterPassword).update('cps_session_v1').digest('hex');
}

/**
 * Checks if the current incoming request has a valid admin session cookie.
 */
export function isRequestAuthenticated(): boolean {
  const cookieStore = cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!sessionToken || !process.env.ADMIN_PASSWORD) return false;

  const expectedToken = getSessionToken();
  return safeEqual(sessionToken, expectedToken);
}

export { SESSION_COOKIE_NAME };
