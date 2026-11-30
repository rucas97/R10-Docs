'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { MessageCircle, X, Send, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

type Msg = { id: string; sender_type: 'user' | 'admin'; content: string; created_at: string };

export function SupportWidget() {
  const pathname = usePathname();
  const [user, setUser] = useState<{ id: string } | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [online, setOnline] = useState<boolean | null>(null);
  const [offlineMsg, setOfflineMsg] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const supa = createClient();
    supa.auth.getUser().then(({ data }) => {
      if (data.user) setUser({ id: data.user.id });
    });
    fetch('/api/support/settings').then(r => r.json()).then(d => {
      setOnline(!!d.currently_online);
      setOfflineMsg(d.offline_message || '');
    }).catch(() => setOnline(false));
  }, []);

  useEffect(() => {
    if (!isOpen || !user) return;
    let cancelled = false;
    const poll = async () => {
      const res = await fetch('/api/support/conversation');
      if (cancelled) return;
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages ?? []);
      }
    };
    poll();
    const id = setInterval(poll, 5000);
    return () => { cancelled = true; clearInterval(id); };
  }, [isOpen, user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  if (!user) return null;
  if (pathname?.startsWith('/admin') || pathname === '/login') return null;

  const send = async () => {
    if (!text.trim() || sending) return;
    const content = text.trim();
    setText('');
    setSending(true);
    try {
      const res = await fetch('/api/support/conversation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setMessages(prev => [...prev, data.message]);
    } catch {
      setText(content);
      alert('ارسال ناموفق');
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      {isOpen && (
        <div className="fixed z-[9998] bottom-24 left-4 sm:bottom-24 sm:left-6 w-[calc(100vw-2rem)] sm:w-96 max-h-[70vh] flex flex-col bg-white dark:bg-[#171717] border border-neutral-200 dark:border-neutral-700 rounded-3xl shadow-2xl overflow-hidden" dir="rtl">
          <div className="flex items-center justify-between p-4 border-b border-neutral-200 dark:border-neutral-800 bg-brand-cobalt dark:bg-brand-blue text-white">
            <div className="flex items-center gap-2">
              <MessageCircle className="w-5 h-5" />
              <span className="text-sm font-bold">پشتیبانی آنلاین</span>
            </div>
            <button onClick={() => setIsOpen(false)} className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center transition">
              <X className="w-4 h-4" />
            </button>
          </div>
          {!online && (
            <div className="px-4 py-2 bg-gold-500/10 text-[11px] text-gold-600 dark:text-gold-400 border-b border-gold-500/20 text-center">
              {offlineMsg}
            </div>
          )}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-neutral-50 dark:bg-[#0A0A0A] min-h-[200px]">
            {messages.length === 0 && (
              <p className="text-xs text-neutral-500 text-center py-8">گفتگو خود را با تیم پشتیبانی آغاز کنید.</p>
            )}
            {messages.map(m => (
              <div key={m.id} className={`flex ${m.sender_type === 'user' ? 'justify-start' : 'justify-end'}`}>
                <div className={`max-w-[80%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${m.sender_type === 'user' ? 'bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white border border-neutral-200 dark:border-neutral-700' : 'bg-brand-cobalt text-white'}`}>
                  {m.content}
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>
          <div className="p-3 border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#171717] flex items-center gap-2">
            <input
              type="text"
              value={text}
              onChange={e => setText(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
              placeholder="پیام خود را بنویسید..."
              className="flex-1 bg-neutral-100 dark:bg-neutral-800 border border-transparent focus:border-brand-cobalt rounded-xl px-3 py-2.5 text-xs outline-none text-neutral-900 dark:text-white"
            />
            <button
              onClick={send}
              disabled={sending || !text.trim()}
              className="w-10 h-10 shrink-0 rounded-xl bg-brand-cobalt hover:bg-brand-cobaltHover text-white flex items-center justify-center transition disabled:opacity-50"
            >
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </button>
          </div>
        </div>
      )}

      <button
        onClick={() => setIsOpen(o => !o)}
        className="fixed z-[9999] bottom-4 left-4 sm:bottom-6 sm:left-6 w-14 h-14 rounded-full bg-brand-cobalt hover:bg-brand-cobaltHover text-white shadow-2xl shadow-brand-cobalt/30 flex items-center justify-center transition active:scale-95"
        aria-label="پشتیبانی"
      >
        {isOpen ? <X className="w-6 h-6" /> : <MessageCircle className="w-6 h-6" />}
      </button>
    </>
  );
}
