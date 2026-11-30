'use client';
import { Check, CheckCheck, Download, FileText, AlertCircle, Clock } from 'lucide-react';

export type SupportMsg = {
  id: string;
  sender_type: 'user' | 'admin';
  content: string;
  created_at: string;
  delivered_at?: string | null;
  read_at?: string | null;
  attachment_url?: string | null;
  attachment_name?: string | null;
  attachment_type?: string | null;
  attachment_size?: number | null;
  _local?: 'sending' | 'failed' | null;
};

function fmtTime(iso: string) {
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tehran',
    }).format(new Date(iso));
  } catch { return ''; }
}

function StatusIcon({ status }: { status: 'sending' | 'sent' | 'read' | 'failed' }) {
  if (status === 'failed') return <Check className="w-3 h-3 text-rose-500" />;
  if (status === 'sending') return <Clock className="w-3 h-3 text-neutral-400 animate-pulse" />;
  if (status === 'read') return <CheckCheck className="w-3.5 h-3.5 text-brand-blue" />;
  return <CheckCheck className="w-3.5 h-3.5 text-neutral-400" />;
}

export function MessageRow({ message, isMine, onRetry }: {
  message: SupportMsg;
  isMine: boolean;
  onRetry?: () => void;
}) {
  const status: 'sending' | 'sent' | 'read' | 'failed' =
    message._local === 'sending' ? 'sending' :
    message._local === 'failed' ? 'failed' :
    message.read_at ? 'read' :
    'sent';

  const isImage = message.attachment_type?.startsWith('image/');

  return (
    <div className={`flex ${isMine ? 'justify-start' : 'justify-end'}`}>
      <div className={`max-w-[80%] flex flex-col ${isMine ? 'items-start' : 'items-end'} gap-1`}>
        {message.attachment_url && (
          <div className={`rounded-2xl overflow-hidden ${isMine ? 'bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700' : 'bg-brand-cobalt'}`}>
            {isImage ? (
              <a href={message.attachment_url} target="_blank" rel="noopener noreferrer">
                <img src={message.attachment_url} alt={message.attachment_name || ''} className="max-w-[240px] max-h-[240px] object-cover" />
              </a>
            ) : (
              <a href={message.attachment_url} target="_blank" rel="noopener noreferrer"
                className={`flex items-center gap-2 p-2.5 text-xs ${isMine ? 'text-neutral-900 dark:text-white' : 'text-white'}`}>
                <FileText className="w-4 h-4 shrink-0" />
                <span className="truncate max-w-[180px]">{message.attachment_name}</span>
                <Download className="w-3.5 h-3.5 shrink-0 opacity-70" />
              </a>
            )}
          </div>
        )}
        {message.content && (
          <div className={`rounded-2xl px-3 py-2 text-xs leading-relaxed whitespace-pre-wrap break-words ${isMine ? 'bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white border border-neutral-200 dark:border-neutral-700' : 'bg-brand-cobalt text-white'}`}>
            {message.content}
          </div>
        )}
        <div className="flex items-center gap-1.5 text-[10px] text-neutral-400 px-1">
          <span dir="ltr">{fmtTime(message.created_at)}</span>
          {isMine && <StatusIcon status={status} />}
          {message._local === 'failed' && onRetry && (
            <button onClick={onRetry} className="text-rose-500 hover:underline">تلاش مجدد</button>
          )}
        </div>
      </div>
    </div>
  );
}
