'use client';
import { useEffect, useRef, useState } from 'react';
import { Send, Loader2 } from 'lucide-react';

type Msg = { id: string; sender_type: 'user'|'admin'; content: string; created_at: string };

export function AdminChatClient({ conversationId, userLabel, initialMessages }: { conversationId: string; userLabel: string; initialMessages: Msg[] }) {
  const [messages, setMessages] = useState(initialMessages);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    const poll = async () => {
      const res = await fetch(`/api/admin/support/conversations/${conversationId}`);
      if (cancelled) return;
      if (res.ok) setMessages((await res.json()).messages ?? []);
    };
    const id = setInterval(poll, 3000);
    return () => { cancelled = true; clearInterval(id); };
  }, [conversationId]);

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages.length]);

  const send = async () => {
    if (!text.trim() || sending) return;
    const content = text.trim();
    setText(''); setSending(true);
    try {
      const res = await fetch(`/api/admin/support/conversations/${conversationId}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setMessages(prev => [...prev, data.message]);
    } catch { setText(content); alert('ارسال ناموفق'); }
    finally { setSending(false); }
  };

  return (
    <div className="bg-[#171717] border border-[#333] rounded-2xl overflow-hidden flex flex-col h-[calc(100vh-14rem)]">
      <div className="p-4 border-b border-[#333]">
        <p className="text-sm font-bold text-white">{userLabel}</p>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#0A0A0A]">
        {messages.map(m => (
          <div key={m.id} className={`flex ${m.sender_type === 'admin' ? 'justify-start' : 'justify-end'}`}>
            <div className={`max-w-[75%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${m.sender_type === 'admin' ? 'bg-gold-500 text-black' : 'bg-[#1E1E1E] text-white border border-[#333]'}`}>
              {m.content}
            </div>
          </div>
        ))}
        <div ref={bottom} />
      </div>
      <div className="p-3 border-t border-[#333] flex items-center gap-2">
        <input
          value={text} onChange={e => setText(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
          placeholder="پاسخ خود را بنویسید..."
          className="flex-1 bg-[#0A0A0A] border border-[#333] rounded-xl px-3 py-2.5 text-xs outline-none text-white focus:border-gold-500"
        />
        <button onClick={send} disabled={sending || !text.trim()}
          className="w-10 h-10 shrink-0 rounded-xl bg-gold-500 hover:bg-gold-600 text-black flex items-center justify-center disabled:opacity-50">
          {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}
