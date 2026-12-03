'use client';
export type PMsg = {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  created_at: string;
  _local?: 'sending' | 'failed' | null;
};

function fmtTime(iso: string) {
  try {
    return new Intl.DateTimeFormat('fa-IR', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tehran' }).format(new Date(iso));
  } catch { return ''; }
}

export function ProjectMessageRow({ message }: { message: PMsg }) {
  if (message.role === 'system') {
    return (
      <div className="flex justify-center my-2">
        <div className="max-w-[85%] bg-gold-500/10 border border-gold-500/30 rounded-2xl px-4 py-3 text-[11px] leading-relaxed text-neutral-700 dark:text-neutral-300 whitespace-pre-wrap">
          {message.content}
        </div>
      </div>
    );
  }
  const isUser = message.role === 'user';
  return (
    <div className={`flex ${isUser ? 'justify-start' : 'justify-end'}`}>
      <div className={`max-w-[80%] flex flex-col ${isUser ? 'items-start' : 'items-end'} gap-1`}>
        <div className={`rounded-2xl px-3 py-2 text-xs leading-relaxed whitespace-pre-wrap break-words ${isUser ? 'bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white border border-neutral-200 dark:border-neutral-700' : 'bg-brand-cobalt text-white'}`}>
          {message.content}
        </div>
        <div className="flex items-center gap-1.5 text-[10px] text-neutral-400 px-1">
          <span dir="ltr">{fmtTime(message.created_at)}</span>
          {message._local === 'sending' && <span className="animate-pulse">⏳</span>}
          {message._local === 'failed' && <span className="text-rose-500">✗</span>}
        </div>
      </div>
    </div>
  );
}
