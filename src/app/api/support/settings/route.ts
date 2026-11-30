import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';

function nowInIran() { return new Date(Date.now() + 3.5 * 3600000); }
function isWithinSchedule(s: any) {
  if (!s?.is_online) return false;
  const now = nowInIran();
  const days = ['sun','mon','tue','wed','thu','fri','sat'];
  const key = days[now.getDay()];
  if (!Array.isArray(s.work_days) || !s.work_days.includes(key)) return false;
  const [sh, sm] = String(s.work_start_time).split(':').map(Number);
  const [eh, em] = String(s.work_end_time).split(':').map(Number);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  return nowMin >= sh * 60 + sm && nowMin <= eh * 60 + em;
}

export async function GET() {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    const supa = createClient(url, key);
    const { data } = await supa.from('support_settings').select('*').eq('id', 1).maybeSingle();
    return NextResponse.json({
      currently_online: isWithinSchedule(data),
      offline_message: data?.offline_message || 'در حال حاضر آفلاین هستیم. پیام خود را بگذارید.',
    });
  } catch {
    return NextResponse.json({ currently_online: false, offline_message: 'خطا' }, { status: 200 });
  }
}
