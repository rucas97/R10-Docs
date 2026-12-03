'use client';
import { useRef, useState } from 'react';
import { Paperclip, Send, Loader2, X, FileText } from 'lucide-react';

export type ProjectAttachment = { url: string; name: string; type: string; size: number };

export function ProjectComposer({ onSend, disabled, projectId }: {
  onSend: (content: string, attachment?: ProjectAttachment) => void;
  disabled?: boolean;
  projectId: string;
}) {
  const [text, setText] = useState('');
  const [uploading, setUploading] = useState(false);
  const [pending, setPending] = useState<ProjectAttachment | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);

  const pickFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) { alert('حداکثر ۲۵ مگابایت'); return; }
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await fetch(`/api/projects/${projectId}/files/quick-upload`, { method: 'POST', body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'آپلود ناموفق');
      setPending({ url: data.url, name: data.name, type: data.type, size: data.size });
    } catch (e: any) { alert(e.message); }
    finally { setUploading(false); }
  };

  const doSend = () => {
    if (!text.trim() && !pending) return;
    onSend(text.trim(), pending || undefined);
    setText(''); setPending(null);
    if (taRef.current) taRef.current.style.height = 'auto';
  };

  return (
    <div className="border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#171717]">
      {pending && (
        <div className="px-3 py-2 flex items-center gap-2 text-xs bg-neutral-50 dark:bg-neutral-900 border-b border-neutral-200 dark:border-neutral-800">
          <FileText className="w-3.5 h-3.5 text-neutral-400" />
          <span className="truncate flex-1">{pending.name}</span>
          <button onClick={() => setPending(null)} className="text-neutral-400 hover:text-rose-500"><X className="w-3.5 h-3.5" /></button>
        </div>
      )}
      <div className="p-2 flex items-end gap-2">
        <button onClick={() => fileRef.current?.click()} disabled={uploading || disabled} title="پیوست"
          className="w-9 h-9 shrink-0 rounded-lg flex items-center justify-center text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-50">
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Paperclip className="w-4 h-4" />}
        </button>
        <input ref={fileRef} type="file" className="hidden" onChange={pickFile}
          accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,image/*" />
        <textarea
          ref={taRef}
          value={text}
          onChange={e => {
            setText(e.target.value);
            e.target.style.height = 'auto';
            e.target.style.height = Math.min(e.target.scrollHeight, 96) + 'px';
          }}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); doSend(); } }}
          placeholder="از فایل‌های پروژه بپرسید یا فایل جدید بفرستید..."
          rows={1}
          disabled={disabled}
          className="flex-1 bg-neutral-100 dark:bg-neutral-800 border border-transparent focus:border-brand-cobalt rounded-xl px-3 py-2 text-xs outline-none text-neutral-900 dark:text-white resize-none max-h-24 min-h-[36px] disabled:opacity-50"
        />
        <button onClick={doSend} disabled={disabled || (!text.trim() && !pending)} title="ارسال"
          className="w-10 h-9 shrink-0 rounded-xl bg-brand-cobalt hover:bg-brand-cobaltHover text-white flex items-center justify-center transition disabled:opacity-50">
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
