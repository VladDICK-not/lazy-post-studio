import { NextRequest, NextResponse } from 'next/server';
import {
  verifyAdminPassword,
  getSessionToken,
  SESSION_COOKIE_NAME,
  isRequestAuthenticated,
} from '@/lib/auth';
import {
  checkLoginRateLimit,
  recordFailedLogin,
  resetLoginRateLimit,
} from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

export async function GET() {
  const authenticated = isRequestAuthenticated();
  return NextResponse.json({ authenticated });
}

export async function POST(req: NextRequest) {
  const clientIp =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'unknown';

  const limit = checkLoginRateLimit(clientIp);
  if (!limit.allowed) {
    const mins = Math.max(1, Math.ceil(limit.retryAfterSeconds / 60));
    return NextResponse.json(
      { error: `Слишком много неудачных попыток. Повторите через ${mins} мин.` },
      {
        status: 429,
        headers: { 'Retry-After': String(limit.retryAfterSeconds) },
      }
    );
  }

  try {
    const { password } = await req.json();

    if (!password || !verifyAdminPassword(password)) {
      const attempt = recordFailedLogin(clientIp);
      if (attempt.locked) {
        return NextResponse.json(
          { error: 'Превышен лимит попыток (5). Повторите через 15 мин.' },
          {
            status: 429,
            headers: { 'Retry-After': String(attempt.retryAfterSeconds) },
          }
        );
      }

      return NextResponse.json(
        { error: `Неверный пароль. Осталось попыток: ${attempt.remaining}` },
        { status: 401 }
      );
    }

    resetLoginRateLimit(clientIp);

    const response = NextResponse.json({ success: true });

    // Set HTTP-only secure cookie valid for 30 days
    response.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: getSessionToken(),
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    });

    return response;
  } catch {
    return NextResponse.json({ error: 'Ошибка сервера' }, { status: 500 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.delete(SESSION_COOKIE_NAME);
  return response;
}
