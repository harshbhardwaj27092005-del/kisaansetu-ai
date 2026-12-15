import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: 'KisanSetu',
    phase: 9,
    pwaEnabled: true,
    supabaseConfigured: isSupabaseConfigured(),
    timestamp: new Date().toISOString(),
  });
}
