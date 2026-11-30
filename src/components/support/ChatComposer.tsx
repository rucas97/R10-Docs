'use client';
import { useRef, useState } from 'react';
import { Smile, Paperclip, Mic, Send, X, Loader2 } from 'lucide-react';

const EMOJIS = ['😀','😃','😄','😁','😆','😅','😂','🤣','😊','😇','🙂','🙃','😉','😌','😍','🥰','😘','😗','😙','😚','😋','😛','😝','😜','🤪','🤨','🧐','🤓','😎','🥳','😏','😒','😞','😔','😟','😕','🙁','☹️','😣','😖','😫','😩','🥺','😢','😭','😤','😠','😡','🤬','🤯','😳','🥵','🥶','😱','😨','😰','😥','😓','🤗','🤔','🤭','🤫','🤥','😶','😐','😑','😬','🙄','😯','😦','😧','😮','😲','🥱','😴','🤤','😪','😵','🤐','🥴','🤢','🤮','🤧','😷','🤒','🤕','👍','👎','👌','🤞','🙏','💪','❤️','🧡','💛','💚','💙','💜','🖤','🤍','💔','💯','🔥','✨','⭐','🌟','💫','🎉','🎊','🎁'];

export type Attachment = { url: string; name: string; type: string; size: number };

export function ChatComposer({ onSend, placeholder = 'پیام خود را بنویسید...' }: {
  onSend: (content: string, attachment?: Attachment) => void;
  placeholder?: string;
}) {
  const [text, setText] = useState('');
  const [showEmojis, setShowEmojis] = useState(false);
  const [listening, setListening] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pending, setPending] = useState<Attachment | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);
  const textRef = useRef('');
  textRef.current = text;

  const insertEmoji = (e: string) => { setText(t => t + e); setShowEmojis(false); };

  const toggleMic = () => {
    if (listening) { recognitionRef.current?.stop(); setListening(false); return; }
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { alert('مرورگر شما از تبدیل گفتار به متن پشتیبانی نمی‌کند.'); return; }
    const rec = new SR();
    rec.lang = 'fa-IR';
    rec.continuous = false;
    rec.interimResults = true;
    const base = textRef.current;
    rec.onresult = (event: any) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) transcript += event.results[i][0].transcript;
      setText(base + (base ? ' ' : '') + transcript);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
    recognitionRef.current = rec;
    setListening(true);
  };

  const pickFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { alert('فایل خیلی بزرگ است (حداکثر ۱۰ مگابایت)'); return; }
    setUploading(true);
    const form = new FormData();
    form.append('file', file);
    try {
      const res = await fetch('/api/support/upload', { method: 'POST', body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'آپلود ناموفق');
      setPending(data);
    } catch (err: any) { alert(err.message); }
    finally { setUploading(false); }
  };

  const doSend = () => {
    if (!text.trim() && !pending) return;
    onSend(text.trim(), pending || undefined);
    setText('');
    setPending(null);
  };

  return (
    <div className="border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#171717]">
      {pending && (
        <div className="px-3 py-2 flex items-center gap-2 text-xs bg-neutral-50 dark:bg-neutral-900 border-b border-neutral-200 dark:border-neutral-800">
          <Paperclip className="w-3.5 h-3.5 text-neutral-400" />
          <span className="truncate flex-1">{pending.name}</span>
          <button onClick={() => setPending(null)} className="text-neutral-400 hover:text-rose-500">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
      {showEmojis && (
        <div className="max-h-48 overflow-y-auto grid grid-cols-8 gap-1 p-2 bg-neutral-50 dark:bg-neutral-900 border-b border-neutral-200 dark:border-neutral-800">
          {EMOJIS.map(e => (
            <button key={e} onClick={() => insertEmoji(e)} className="text-xl hover:bg-neutral-200 dark:hover:bg-neutral-800 rounded p-1">
              {e}
            </button>
          ))}
        </div>
      )}
      <div className="p-2 flex items-end gap-1">
        <button onClick={() => setShowEmojis(s => !s)} title="ایموجی"
          className="w-9 h-9 shrink-0 rounded-lg flex items-center justify-center text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition">
          <Smile className="w-4 h-4" />
        </button>
        <button onClick={() => fileRef.current?.click()} disabled={uploading} title="پیوست"
          className="w-9 h-9 shrink-0 rounded-lg flex items-center justify-center text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition disabled:opacity-50">
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Paperclip className="w-4 h-4" />}
        </button>
        <button onClick={toggleMic} title="ضبط صدا"
          className={`w-9 h-9 shrink-0 rounded-lg flex items-center justify-center transition ${listening ? 'bg-rose-500 text-white animate-pulse' : 'text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800'}`}>
          <Mic className="w-4 h-4" />
        </button>
        <input ref={fileRef} type="file" className="hidden" onChange={pickFile}
          accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip" />
        <textarea
          value={text}
          onChange={e => {
            setText(e.target.value);
            e.target.style.height = 'auto';
            e.target.style.height = Math.min(e.target.scrollHeight, 96) + 'px';
          }}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); doSend(); } }}
          placeholder={placeholder}
          rows={1}
          className="flex-1 bg-neutral-100 dark:bg-neutral-800 border border-transparent focus:border-brand-cobalt rounded-xl px-3 py-2 text-xs outline-none text-neutral-900 dark:text-white resize-none max-h-24 min-h-[36px]"
        />
        <button onClick={doSend} disabled={!text.trim() && !pending} title="ارسال"
          className="w-10 h-9 shrink-0 rounded-xl bg-brand-cobalt hover:bg-brand-cobaltHover text-white flex items-center justify-center transition disabled:opacity-50">
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
