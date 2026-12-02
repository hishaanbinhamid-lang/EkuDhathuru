import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Telegram sends every message people send to @EkuDhathuruBot here.
// We pass it to the database, which checks the secret and replies.
export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    const secret = request.headers.get('x-telegram-bot-api-secret-token') || '';
    const update = await request.json();
    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
      auth: { persistSession: false },
    });
    await supabase.rpc('telegram_webhook', { p_secret: secret, p_update: update });
  } catch (e) {
    console.error('telegram webhook error', e);
  }
  // Always answer OK so Telegram doesn't keep retrying
  return NextResponse.json({ ok: true });
}

export async function GET() {
  return NextResponse.json({ ok: true, info: 'Eku Dhathuru Telegram webhook' });
}
