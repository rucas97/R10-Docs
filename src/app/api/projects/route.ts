import { NextRequest, NextResponse } from 'next/server';
import { createClient as createServer } from '@/lib/supabase/server';

export const runtime = 'nodejs';

export async function GET() {
  const supa = await createServer();
  const { data: { user } } = await supa.auth.getUser();
  if (!user) return NextResponse.json({ projects: [] });
  const { data } = await supa.from('projects').select('*').eq('user_id', user.id).order('updated_at', { ascending: false });
  return NextResponse.json({ projects: data ?? [] });
}

export async function POST(req: NextRequest) {
  const supa = await createServer();
  const { data: { user } } = await supa.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { name } = await req.json();
  const clean = String(name || '').trim();
  if (!clean) return NextResponse.json({ error: 'نام خالی' }, { status: 400 });
  const { data, error } = await supa.from('projects').insert({ user_id: user.id, name: clean }).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ project: data });
}
