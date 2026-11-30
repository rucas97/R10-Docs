import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function adminClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const admin = adminClient();
    const { data: conv } = await admin.from('support_conversations').select('*').eq('id', id).maybeSingle();
    if (!conv) return NextResponse.json({ error: 'not found' }, { status: 404 });

    const now = new Date().toISOString();
    await admin.from('support_messages')
      .update({ delivered_at: now, read_at: now })
      .eq('conversation_id', id)
      .eq('sender_type', 'user')
      .is('read_at', null);

    const { data: messages } = await admin.from('support_messages')
      .select('id, sender_type, content, created_at, delivered_at, read_at, attachment_url, attachment_name, attachment_type, attachment_size')
      .eq('conversation_id', id).order('created_at', { ascending: true });

    await admin.from('support_conversations').update({ unread_for_admin: false }).eq('id', id);
    return NextResponse.json({ conversation: conv, messages: messages ?? [] });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'err' }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const admin = adminClient();
    const body = await req.json();
    const text = String(body.content || '').trim();
    const attachmentUrl = body.attachment_url || body.url || null;
    if (!text && !attachmentUrl) return NextResponse.json({ error: 'پیام خالی' }, { status: 400 });

    const { data: msg, error } = await admin.from('support_messages').insert({
      conversation_id: id,
      sender_type: 'admin',
      content: text,
      attachment_url: attachmentUrl,
      attachment_name: body.attachment_name || body.name || null,
      attachment_type: body.attachment_type || body.type || null,
      attachment_size: body.attachment_size || body.size || null,
    }).select().single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    await admin.from('support_conversations').update({
      last_message_at: new Date().toISOString(),
      last_message_preview: text.slice(0, 120) || (body.attachment_name || 'پیوست'),
    }).eq('id', id);

    return NextResponse.json({ message: msg });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'err' }, { status: 500 });
  }
}
