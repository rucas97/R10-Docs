import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';

function nowInIran() { return new Date(Date.now() + 3.5 * 3600000); }

function isCurrentlyOnline(s: any) {
  if (!s) return false;
  if (s.is_online === false) return false;
  if (!Array.isArray(s.work_days) || s.work_days.length === 0) return true;
  const now = nowInIran();
  const days = ['sun','mon','tue','wed','thu','fri','sat'];
  if (!s.work_days.includes(days[now.getDay()])) return false;
  const parse = (t: string) => {
    const [h, m] = String(t).split(':').map(Number);
    return h * 60 + m;
  };
  const start = parse(s.work_start_time);
  const end = parse(s.work_end_time);
  const cur = now.getHours() * 60 + now.getMinutes();
  if (start <= end) return cur >= start && cur <= end;
  return cur >= start || cur <= end;
}

export async function GET() {
  try {
    const supa = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
    const { data } = await supa.from('support_settings').select('*').eq('id', 1).maybeSingle();
    return NextResponse.json({
      currently_online: isCurrentlyOnline(data),
      offline_message: data?.offline_message || 'در حال حاضر آفلاین هستیم. پیام خود را بگذارید.',
    });
  } catch {
    return NextResponse.json({ currently_online: true, offline_message: '' });
  }
}
