'use client';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { MessageRow, type SupportMsg } from '@/components/support/MessageRow';
import { ChatComposer, type Attachment } from '@/components/support/ChatComposer';

export function AdminChatClient({ conversationId, userLabel, initialMessages }: {
  conversationId: string;
  userLabel: string;
  initialMessages: SupportMsg[];
}) {
  const [messages, setMessages] = useState<SupportMsg[]>(initialMessages);
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    const poll = async () => {
      const res = await fetch(`/api/admin/support/conversations/${conversationId}`);
      if (cancelled || !res.ok) return;
      const data = await res.json();
      const serverMsgs: SupportMsg[] = data.messages ?? [];
      const serverIds = new Set(serverMsgs.map(m => m.id));
      setMessages(prev => {
        const failed = prev.filter(m => m._local === 'failed' && !serverIds.has(m.id));
        return [...serverMsgs, ...failed];
      });
    };
    const id = setInterval(poll, 3000);
    return () => { cancelled = true; clearInterval(id); };
  }, [conversationId]);

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages.length]);

  const send = async (content: string, attachment?: Attachment) => {
    const tempId = `tmp-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setMessages(prev => [...prev, {
      id: tempId, sender_type: 'admin', content, created_at: new Date().toISOString(),
      attachment_url: attachment?.url, attachment_name: attachment?.name,
      attachment_type: attachment?.type, attachment_size: attachment?.size,
      _local: 'sending',
    }]);
    try {
      const res = await fetch(`/api/admin/support/conversations/${conversationId}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content,
          attachment_url: attachment?.url, attachment_name: attachment?.name,
          attachment_type: attachment?.type, attachment_size: attachment?.size,
        }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setMessages(prev => prev.map(m => m.id === tempId ? { ...data.message, _local: null } : m));
    } catch {
      setMessages(prev => prev.map(m => m.id === tempId ? { ...m, _local: 'failed' } : m));
    }
  };

  const retry = async (msg: SupportMsg) => {
    setMessages(prev => prev.filter(m => m.id !== msg.id));
    await send(msg.content, msg.attachment_url ? {
      url: msg.attachment_url, name: msg.attachment_name || '', type: msg.attachment_type || '', size: msg.attachment_size || 0,
    } : undefined);
  };

  return (
    <div className="bg-[#171717] border border-[#333] rounded-2xl overflow-hidden flex flex-col h-[calc(100vh-10rem)]" dir="rtl">
      <div className="p-3 border-b border-[#333] flex items-center justify-between shrink-0">
        <Link href="/admin/support" className="flex items-center gap-1.5 text-xs text-neutral-400 hover:text-white">
          <ArrowRight className="w-3.5 h-3.5" /> بازگشت
        </Link>
        <p className="text-sm font-bold text-white truncate" dir="ltr">{userLabel}</p>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#0A0A0A]">
        {messages.map(m => (
          <MessageRow key={m.id} message={m} isMine={m.sender_type === 'admin'} onRetry={() => retry(m)} />
        ))}
        <div ref={bottom} />
      </div>
      <ChatComposer onSend={send} placeholder="پاسخ خود را بنویسید..." />
    </div>
  );
}
