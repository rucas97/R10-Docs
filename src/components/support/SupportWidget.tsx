'use client';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { MessageCircle, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { MessageRow, type SupportMsg } from './MessageRow';
import { ChatComposer, type Attachment } from './ChatComposer';

export function SupportWidget() {
  const pathname = usePathname();
  const [user, setUser] = useState<{ id: string } | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<SupportMsg[]>([]);
  const [online, setOnline] = useState<boolean>(true);
  const [offlineMsg, setOfflineMsg] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const supa = createClient();
    supa.auth.getUser().then(({ data }) => { if (data.user) setUser({ id: data.user.id }); });
    if (user) {
      fetch('/api/support/settings').then(r => r.json()).then(d => {
        setOnline(d.currently_online !== false);
        setOfflineMsg(d.offline_message || '');
      }).catch(() => setOnline(true));
    }
  }, []);

  useEffect(() => {
    if (!isOpen || !user) return;
    let cancelled = false;
    const poll = async () => {
      const res = await fetch('/api/support/conversation');
      if (cancelled || !res.ok) return;
      const data = await res.json();
      const serverMsgs: SupportMsg[] = data.messages ?? [];
      const serverIds = new Set(serverMsgs.map(m => m.id));
      setMessages(prev => {
        const failed = prev.filter(m => m._local === 'failed' && !serverIds.has(m.id));
        return [...serverMsgs, ...failed];
      });
    };
    poll();
    const id = setInterval(poll, 5000);
    return () => { cancelled = true; clearInterval(id); };
  }, [isOpen, user]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages.length]);

  if (!user) return null;
  if (pathname?.startsWith('/admin') || pathname === '/login') return null;

  const recentAdminReply = messages.some(m => m.sender_type === 'admin' && (Date.now() - new Date(m.created_at).getTime()) < 10 * 60000);
  const showOffline = !online && !recentAdminReply;

  const send = async (content: string, attachment?: Attachment) => {
    const tempId = `tmp-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setMessages(prev => [...prev, {
      id: tempId, sender_type: 'user', content, created_at: new Date().toISOString(),
      attachment_url: attachment?.url, attachment_name: attachment?.name,
      attachment_type: attachment?.type, attachment_size: attachment?.size,
      _local: 'sending',
    }]);
    try {
      const res = await fetch('/api/support/conversation', {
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
    <>
      {isOpen && (
        <div className="fixed z-[9998] bottom-20 left-4 sm:bottom-24 sm:left-6 w-[calc(100vw-2rem)] sm:w-[440px] h-[calc(100vh-8rem)] sm:h-[600px] sm:max-h-[80vh] flex flex-col bg-white dark:bg-[#171717] border border-neutral-200 dark:border-neutral-700 rounded-3xl shadow-2xl overflow-hidden" dir="rtl">
          <div className="flex items-center justify-between p-4 border-b border-neutral-200 dark:border-neutral-800 bg-brand-cobalt dark:bg-brand-blue text-white shrink-0">
            <div className="flex items-center gap-2">
              <MessageCircle className="w-5 h-5" />
              <span className="text-sm font-bold">پشتیبانی آنلاین</span>
            </div>
            <button onClick={() => setIsOpen(false)} className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center transition">
              <X className="w-4 h-4" />
            </button>
          </div>
          {showOffline && offlineMsg && (
            <div className="px-4 py-2 bg-gold-500/10 text-[11px] text-gold-600 dark:text-gold-400 border-b border-gold-500/20 text-center shrink-0">
              {offlineMsg}
            </div>
          )}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-neutral-50 dark:bg-[#0A0A0A]">
            {messages.length === 0 && (
              <p className="text-xs text-neutral-500 text-center py-8">گفتگو خود را با تیم پشتیبانی آغاز کنید.</p>
            )}
            {messages.map(m => (
              <MessageRow key={m.id} message={m} isMine={m.sender_type === 'user'} onRetry={() => retry(m)} />
            ))}
            <div ref={bottomRef} />
          </div>
          <ChatComposer onSend={send} placeholder="پیام خود را بنویسید..." />
        </div>
      )}
      <button onClick={() => setIsOpen(o => !o)} aria-label="پشتیبانی"
        className="fixed z-[9999] bottom-4 left-4 sm:bottom-6 sm:left-6 w-14 h-14 rounded-full bg-brand-cobalt hover:bg-brand-cobaltHover text-white shadow-2xl shadow-brand-cobalt/30 flex items-center justify-center transition active:scale-95">
        {isOpen ? <X className="w-6 h-6" /> : <MessageCircle className="w-6 h-6" />}
      </button>
    </>
  );
}
