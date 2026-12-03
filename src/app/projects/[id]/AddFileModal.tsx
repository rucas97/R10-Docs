'use client';
import { useState, useRef, useEffect } from 'react';
import { X, Upload, MessageSquare, HardDrive, Loader2 } from 'lucide-react';

type Chat = { id: string; title: string; file_name: string | null; page_count: number | null };
type DriveFile = { id: string; name: string; mimeType: string; size?: string };

export function AddFileModal({
  projectId, availableChats, onClose, onUploaded,
}: {
  projectId: string;
  availableChats: Chat[];
  onClose: () => void;
  onUploaded: (r: { file: any; systemMessage: any; projectSummary: string }) => void;
}) {
  const [tab, setTab] = useState<'local' | 'chat' | 'drive'>('local');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const [driveConnected, setDriveConnected] = useState<boolean | null>(null);
  const [driveFiles, setDriveFiles] = useState<DriveFile[]>([]);
  const [driveLoading, setDriveLoading] = useState(false);
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    if (tab !== 'drive') return;
    let cancelled = false;
    setDriveLoading(true);
    setErr(null);
    fetch(`/api/projects/${projectId}/drive/files`)
      .then(r => r.json())
      .then(d => { if (!cancelled) { setDriveConnected(!!d.connected); setDriveFiles(d.files || []); } })
      .catch(() => { if (!cancelled) setDriveConnected(false); })
      .finally(() => { if (!cancelled) setDriveLoading(false); });
    return () => { cancelled = true; };
  }, [tab, projectId]);

  const connectDrive = async () => {
    setConnecting(true);
    setErr(null);
    try {
      const res = await fetch(`/api/projects/google-drive/auth-url?project_id=${projectId}`);
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error || 'شروع OAuth ناموفق');
      window.location.href = data.url;
    } catch (e: any) {
      setErr(e.message);
      setConnecting(false);
    }
  };

  const uploadLocal = async (file: File) => {
    setBusy(true); setErr(null); setStatus(`در حال آپلود «${file.name}»...`);
    try {
      const form = new FormData(); form.append('file', file);
      const res = await fetch(`/api/projects/${projectId}/files`, { method: 'POST', body: form });
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) throw new Error('پاسخ نامعتبر');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'خطا');
      onUploaded(data);
      setStatus(`«${file.name}» اضافه شد`);
    } catch (e: any) { setErr(e.message); }
    finally { setBusy(false); }
  };

  const importFromChat = async (chatId: string) => {
    setBusy(true); setErr(null); setStatus('در حال کپی از گفتگو...');
    try {
      const res = await fetch(`/api/projects/${projectId}/files/from-chat`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: chatId }),
      });
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) throw new Error('پاسخ نامعتبر');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'خطا');
      onUploaded(data);
      setStatus('اضافه شد');
    } catch (e: any) { setErr(e.message); }
    finally { setBusy(false); }
  };

  const importDrive = async (f: DriveFile) => {
    setBusy(true); setErr(null); setStatus(`در حال دریافت «${f.name}» از Drive...`);
    try {
      const res = await fetch(`/api/projects/${projectId}/drive/import`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileId: f.id, fileName: f.name, mimeType: f.mimeType }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'خطا');
      onUploaded(data);
      setStatus('اضافه شد');
    } catch (e: any) { setErr(e.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4" dir="rtl">
      <div className="absolute inset-0 bg-black/60" onClick={busy ? undefined : onClose} />
      <div className="relative w-full max-w-md bg-white dark:bg-[#171717] border border-neutral-200 dark:border-neutral-800 rounded-3xl shadow-2xl overflow-hidden max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-neutral-200 dark:border-neutral-800">
          <h3 className="text-sm font-bold text-neutral-900 dark:text-white">افزودن فایل به پروژه</h3>
          <button onClick={onClose} disabled={busy} className="w-8 h-8 rounded-lg flex items-center justify-center text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-30">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1 p-3 border-b border-neutral-200 dark:border-neutral-800">
          {(['local','chat','drive'] as const).map(k => (
            <button key={k} onClick={() => setTab(k)}
              className={`flex flex-col items-center gap-1 py-2 rounded-xl text-[11px] font-bold transition ${tab === k ? 'bg-brand-cobalt text-white' : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300'}`}>
              {k === 'local' ? <Upload className="w-4 h-4" /> : k === 'chat' ? <MessageSquare className="w-4 h-4" /> : <HardDrive className="w-4 h-4" />}
              {k === 'local' ? 'آپلود' : k === 'chat' ? 'از گفتگو' : 'Drive'}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {err && <div className="mb-3 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400">{err}</div>}
          {status && busy && <div className="mb-3 flex items-center gap-2 text-xs text-neutral-500"><Loader2 className="w-3.5 h-3.5 animate-spin" /> {status}</div>}

          {tab === 'local' && (
            <>
              <p className="text-xs text-neutral-500 mb-3">PDF، Word، Excel، PowerPoint، تصویر، متن یا CSV. حداکثر ۲۵ مگابایت.</p>
              <button onClick={() => fileRef.current?.click()} disabled={busy}
                className="w-full py-8 rounded-2xl border-2 border-dashed border-neutral-300 dark:border-neutral-700 hover:border-gold-500 text-neutral-500 text-xs flex flex-col items-center gap-2 disabled:opacity-50">
                <Upload className="w-6 h-6" /> انتخاب فایل
              </button>
              <input ref={fileRef} type="file" multiple className="hidden" onChange={async e => {
                const list = Array.from(e.target.files || []); e.target.value = '';
                for (const f of list) await uploadLocal(f);
                setStatus('');
              }} accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,image/*" />
            </>
          )}

          {tab === 'chat' && (
            availableChats.length === 0 ? (
              <p className="text-xs text-neutral-500 text-center py-8">گفتگویی با فایل وجود ندارد.</p>
            ) : (
              <div className="space-y-2">
                {availableChats.map(c => (
                  <button key={c.id} onClick={() => importFromChat(c.id)} disabled={busy}
                    className="w-full text-right p-3 rounded-xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:border-brand-cobalt transition disabled:opacity-50">
                    <p className="text-xs font-bold text-neutral-900 dark:text-white truncate">{c.title}</p>
                    <p className="text-[10px] text-neutral-500 truncate">{c.file_name || '—'}</p>
                  </button>
                ))}
              </div>
            )
          )}

          {tab === 'drive' && (
            <>
              {driveLoading && <div className="text-center py-8"><Loader2 className="w-6 h-6 animate-spin text-neutral-400 mx-auto" /></div>}

              {!driveLoading && driveConnected === false && (
                <div className="text-center py-8">
                  <HardDrive className="w-10 h-10 text-neutral-400 mx-auto mb-3" />
                  <p className="text-sm font-bold text-neutral-700 dark:text-neutral-300 mb-1">اتصال به گوگل درایو</p>
                  <p className="text-[11px] text-neutral-500 mb-4">برای وارد کردن فایل‌ها، دسترسی خواندنی بگیرید.</p>
                  <button onClick={connectDrive} disabled={connecting}
                    className="px-5 py-2.5 rounded-xl bg-brand-cobalt hover:bg-brand-cobaltHover text-white text-xs font-bold disabled:opacity-50 inline-flex items-center gap-2">
                    {connecting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    اتصال به Google Drive
                  </button>
                </div>
              )}

              {!driveLoading && driveConnected === true && (
                <div className="space-y-2">
                  {driveFiles.length === 0 && <p className="text-xs text-neutral-500 text-center py-6">فایلی در Drive پیدا نشد.</p>}
                  {driveFiles.map(f => (
                    <button key={f.id} onClick={() => importDrive(f)} disabled={busy}
                      className="w-full text-right p-3 rounded-xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:border-brand-cobalt transition disabled:opacity-50 flex items-center gap-2">
                      <HardDrive className="w-4 h-4 text-neutral-400 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-neutral-900 dark:text-white truncate">{f.name}</p>
                        <p className="text-[10px] text-neutral-500">{f.mimeType.split('.').pop()}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
