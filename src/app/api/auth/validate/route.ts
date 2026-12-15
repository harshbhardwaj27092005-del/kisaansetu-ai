import { NextResponse } from 'next/server';
import { validateSignInInput, validateSignUpInput } from '@/lib/validation/auth';

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return NextResponse.json({ valid: false, error: 'Invalid request body.' }, { status: 400 });
    }
    const body = raw as Record<string, unknown>;
    const action = body.action === 'signup' ? 'signup' : 'signin';

    if (action === 'signup') {
      const result = validateSignUpInput(body);
      if (!result.valid || !result.sanitized) {
        return NextResponse.json({ valid: false, error: result.error }, { status: 400 });
      }
      const { email, fullName, district, role, preferredLanguage } = result.sanitized;
      return NextResponse.json({
        valid: true,
        sanitized: { email, fullName, district, role, preferredLanguage },
      });
    }

    const result = validateSignInInput(body);
    if (!result.valid || !result.sanitized) {
      return NextResponse.json({ valid: false, error: result.error }, { status: 400 });
    }
    return NextResponse.json({
      valid: true,
      sanitized: { email: result.sanitized.email },
    });
  } catch {
    return NextResponse.json({ valid: false, error: 'Invalid request body.' }, { status: 400 });
  }
}
