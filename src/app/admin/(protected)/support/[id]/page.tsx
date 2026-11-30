import { AdminChatClient } from './AdminChatClient';
import { createClient } from '@supabase/supabase-js';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { notFound } from 'next/navigation';

export default async function AdminChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
  const { data: conv } = await admin.from('support_conversations').select('*').eq('id', id).maybeSingle();
  if (!conv) notFound();
  const { data: messages } = await admin.from('support_messages')
    .select('id, sender_type, content, created_at').eq('conversation_id', id).order('created_at', { ascending: true });
  await admin.from('support_conversations').update({ unread_for_admin: false }).eq('id', id);

  return (
    <div>
      <Link href="/admin/support" className="inline-flex items-center gap-2 text-sm font-bold text-neutral-400 hover:text-white mb-4">
        <ArrowRight className="w-4 h-4" /> بازگشت
      </Link>
      <AdminChatClient
        conversationId={id}
        userLabel={conv.user_email || conv.user_phone || conv.user_id}
        initialMessages={messages ?? []}
      />
    </div>
  );
}
