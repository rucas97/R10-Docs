import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function supa() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
}

export async function GET() {
  const { data } = await supa().from('support_settings').select('*').eq('id', 1).maybeSingle();
  return NextResponse.json(data ?? {});
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { error } = await supa().from('support_settings').update({
      is_online: !!body.is_online,
      work_days: Array.isArray(body.work_days) ? body.work_days : ['sat','sun','mon','tue','wed','thu'],
      work_start_time: body.work_start_time || '09:00',
      work_end_time: body.work_end_time || '18:00',
      offline_message: body.offline_message || 'در حال حاضر آفلاین هستیم. پیام خود را بگذارید.',
    }).eq('id', 1);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'err' }, { status: 500 });
  }
}
