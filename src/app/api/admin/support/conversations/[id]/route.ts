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
    const { data: messages } = await admin.from('support_messages')
      .select('id, sender_type, content, created_at')
      .eq('conversation_id', id)
      .order('created_at', { ascending: true });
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
    const { content } = await req.json();
    const text = String(content || '').trim();
    if (!text) return NextResponse.json({ error: 'خالی' }, { status: 400 });

    const { data: msg, error } = await admin.from('support_messages').insert({
      conversation_id: id,
      sender_type: 'admin',
      content: text,
    }).select().single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    await admin.from('support_conversations').update({
      last_message_at: new Date().toISOString(),
      last_message_preview: text.slice(0, 120),
    }).eq('id', id);

    return NextResponse.json({ message: msg });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'err' }, { status: 500 });
  }
}
