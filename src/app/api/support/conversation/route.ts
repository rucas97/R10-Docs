import { NextRequest, NextResponse } from 'next/server';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { createClient as createAdminClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function setup() {
  const supa = await createServerClient();
  const { data: { user } } = await supa.auth.getUser();
  if (!user) return { user: null, admin: null };
  const admin = createAdminClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
  return { user, admin };
}

export async function GET() {
  try {
    const { user, admin } = await setup();
    if (!user || !admin) return NextResponse.json({ conversation: null, messages: [] });

    const { data: conv } = await admin.from('support_conversations')
      .select('*').eq('user_id', user.id).eq('status', 'open')
      .order('created_at', { ascending: false }).limit(1).maybeSingle();

    if (!conv) return NextResponse.json({ conversation: null, messages: [] });

    const now = new Date().toISOString();
    await admin.from('support_messages')
      .update({ delivered_at: now, read_at: now })
      .eq('conversation_id', conv.id)
      .eq('sender_type', 'admin')
      .is('read_at', null);

    const { data: messages } = await admin.from('support_messages')
      .select('id, sender_type, content, created_at, delivered_at, read_at, attachment_url, attachment_name, attachment_type, attachment_size')
      .eq('conversation_id', conv.id)
      .order('created_at', { ascending: true });

    return NextResponse.json({ conversation: conv, messages: messages ?? [] });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'err' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { user, admin } = await setup();
    if (!user || !admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const text = String(body.content || '').trim();
    const attachmentUrl = body.attachment_url || body.url || null;
    if (!text && !attachmentUrl) return NextResponse.json({ error: 'پیام خالی' }, { status: 400 });

    let { data: conv } = await admin.from('support_conversations')
      .select('*').eq('user_id', user.id).eq('status', 'open')
      .order('created_at', { ascending: false }).limit(1).maybeSingle();

    if (!conv) {
      const { data: newConv, error: e } = await admin.from('support_conversations').insert({
        user_id: user.id, user_email: user.email ?? null, user_phone: user.phone ?? null, status: 'open',
      }).select().single();
      if (e) return NextResponse.json({ error: e.message }, { status: 500 });
      conv = newConv;
    }

    const { data: msg, error: mErr } = await admin.from('support_messages').insert({
      conversation_id: conv.id,
      sender_type: 'user',
      content: text,
      attachment_url: attachmentUrl,
      attachment_name: body.attachment_name || body.name || null,
      attachment_type: body.attachment_type || body.type || null,
      attachment_size: body.attachment_size || body.size || null,
    }).select().single();
    if (mErr) return NextResponse.json({ error: mErr.message }, { status: 500 });

    await admin.from('support_conversations').update({
      last_message_at: new Date().toISOString(),
      last_message_preview: text.slice(0, 120) || (body.attachment_name || 'پیوست'),
      unread_for_admin: true,
    }).eq('id', conv.id);

    return NextResponse.json({ conversation: conv, message: msg });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'err' }, { status: 500 });
  }
}
