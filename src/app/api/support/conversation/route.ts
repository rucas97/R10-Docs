import { NextRequest, NextResponse } from 'next/server';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { createClient as createAdminClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function getUserAndAdmin() {
  const supa = await createServerClient();
  const { data: { user } } = await supa.auth.getUser();
  if (!user) return { user: null, admin: null };
  const admin = createAdminClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
  return { user, admin };
}

export async function GET() {
  try {
    const { user, admin } = await getUserAndAdmin();
    if (!user || !admin) return NextResponse.json({ conversation: null, messages: [] });

    const { data: conv } = await admin
      .from('support_conversations')
      .select('*')
      .eq('user_id', user.id)
      .eq('status', 'open')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!conv) return NextResponse.json({ conversation: null, messages: [] });

    const { data: messages } = await admin
      .from('support_messages')
      .select('id, sender_type, content, created_at')
      .eq('conversation_id', conv.id)
      .order('created_at', { ascending: true });

    return NextResponse.json({ conversation: conv, messages: messages ?? [] });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'err' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { user, admin } = await getUserAndAdmin();
    if (!user || !admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { content } = await req.json();
    const text = String(content || '').trim();
    if (!text) return NextResponse.json({ error: 'خالی' }, { status: 400 });

    let { data: conv } = await admin
      .from('support_conversations')
      .select('*')
      .eq('user_id', user.id)
      .eq('status', 'open')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!conv) {
      const { data: newConv, error: convErr } = await admin.from('support_conversations').insert({
        user_id: user.id,
        user_email: user.email ?? null,
        user_phone: user.phone ?? null,
        status: 'open',
      }).select().single();
      if (convErr) return NextResponse.json({ error: convErr.message }, { status: 500 });
      conv = newConv;
    }

    const { data: msg, error: msgErr } = await admin.from('support_messages').insert({
      conversation_id: conv.id,
      sender_type: 'user',
      content: text,
    }).select().single();
    if (msgErr) return NextResponse.json({ error: msgErr.message }, { status: 500 });

    await admin.from('support_conversations').update({
      last_message_at: new Date().toISOString(),
      last_message_preview: text.slice(0, 120),
      unread_for_admin: true,
    }).eq('id', conv.id);

    return NextResponse.json({ conversation: conv, message: msg });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'err' }, { status: 500 });
  }
}
