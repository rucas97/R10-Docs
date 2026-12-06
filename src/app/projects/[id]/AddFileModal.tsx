'use client';
import { useState, useRef, useEffect } from 'react';
import { X, Upload, MessageSquare, HardDrive, Loader2 } from 'lucide-react';

type Chat = { id: string; title: string; file_name: string | null; page_count: number | null };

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
  const [connecting, setConnecting] = useState(false);
  const [pickerLoading, setPickerLoading] = useState(false);

  useEffect(() => {
    fetch(`/api/projects/google-drive/status?project_id=${projectId}`)
      .then(r => r.json())
      .then(d => setDriveConnected(!!d.connected))
      .catch(() => setDriveConnected(false));
  }, [projectId]);

  useEffect(() => {
    if (tab !== 'drive') return;
    setErr(null);
    fetch(`/api/projects/google-drive/status?project_id=${projectId}`)
      .then(r => r.json())
      .then(d => setDriveConnected(!!d.connected))
      .catch(() => setDriveConnected(false));
  }, [tab, projectId]);

  const loadGooglePickerScript = (): Promise<void> => new Promise((resolve, reject) => {
    if ((window as any).google?.picker) { resolve(); return; }
    const script = document.createElement('script');
    script.src = 'https://apis.google.com/js/api.js';
    script.onload = () => (window as any).gapi.load('picker', () => resolve());
    script.onerror = () => reject(new Error('بارگذاری Google Picker ناموفق بود.'));
    document.body.appendChild(script);
  });

  const openPicker = async () => {
    setPickerLoading(true);
    setErr(null);
    try {
      const apiKey = process.env.NEXT_PUBLIC_GOOGLE_API_KEY;
      if (!apiKey) {
        throw new Error('کلید Google API تنظیم نشده است. لطفاً با پشتیبانی تماس بگیرید.');
      }

      await loadGooglePickerScript();
      const google = (window as any).google;
      if (!google?.picker) throw new Error('Google Picker در دسترس نیست.');

      const tokenRes = await fetch(`/api/projects/google-drive/get-access-token?project_id=${projectId}`);
      const tokenData = await tokenRes.json();
      
      if (tokenData.disconnected) {
        setDriveConnected(false);
        setPickerLoading(false);
        await connectDrive(); // Auto-trigger OAuth flow
        return;
      }
      
      if (!tokenRes.ok || !tokenData.access_token) {
        throw new Error(tokenData.error || 'عدم دریافت توکن دسترسی — لطفاً دوباره متصل شوید.');
      }

      const picker = new google.picker.PickerBuilder()
        .addView(google.picker.ViewId.DOCS)
        .setOAuthToken(tokenData.access_token)
        .setDeveloperKey(apiKey)
        .setCallback(async (data: any) => {
          if (data.action === google.picker.Action.PICKED) {
            const file = data.docs[0];
            setStatus(`در حال دریافت «${file.name}»...`);
            setBusy(true);
            try {
              const res = await fetch(`/api/projects/${projectId}/drive/import`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ fileId: file.id, fileName: file.name, mimeType: file.mimeType, accessToken: tokenData.access_token }),
              });
              const result = await res.json();
              if (!res.ok) throw new Error(result.error || 'دریافت ناموفق');
              onUploaded(result);
              setStatus('اضافه شد');
            } catch (e: any) {
              setErr(e.message);
            } finally {
              setBusy(false);
            }
          }
        })
        .build();
      picker.setVisible(true);
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setPickerLoading(false);
    }
  };

  const connectDrive = async () => {
    setConnecting(true);
    setErr(null);
    try {
      const authRes = await fetch(`/api/projects/google-drive/auth-url?project_id=${projectId}`);
      const authData = await authRes.json();
      if (!authRes.ok || !authData.url) throw new Error(authData.error || 'شروع OAuth ناموفق');

      const width = 500, height = 650;
      const left = window.screenX + (window.outerWidth - width) / 2;
      const top = window.screenY + (window.outerHeight - height) / 2;
      const popup = window.open(authData.url, 'drive-oauth', `width=${width},height=${height},left=${left},top=${top}`);

      if (!popup) {
        window.location.href = authData.url;
        return;
      }

      let attempts = 0;
      const maxAttempts = 200;
      const interval = setInterval(async () => {
        attempts++;
        try {
          const statusRes = await fetch(`/api/projects/google-drive/status?project_id=${projectId}`);
          const statusData = await statusRes.json();
          if (statusData.connected) {
            clearInterval(interval);
            try { popup.close(); } catch {}
            setDriveConnected(true);
            setConnecting(false);
            await openPicker();
            return;
          }
        } catch {}

        if (attempts >= maxAttempts || popup.closed) {
          clearInterval(interval);
          setConnecting(false);
          try {
            const statusRes = await fetch(`/api/projects/google-drive/status?project_id=${projectId}`);
            const statusData = await statusRes.json();
            if (statusData.connected) {
              setDriveConnected(true);
              await openPicker();
            }
          } catch {}
        }
      }, 1500);
    } catch (e: any) {
      setErr(e.message);
      setConnecting(false);
    }
  };

  const handleDriveAction = async () => {
    if (driveConnected) await openPicker();
    else await connectDrive();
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

  return (
    <div className="fixed inset-0 z-[1000] flex items-end sm:items-center justify-center p-0 sm:p-4" dir="rtl">
      <div className="absolute inset-0 bg-black/60 z-[999]" onClick={busy ? undefined : onClose} />
      <div className="relative z-[1000] w-full max-w-md bg-white dark:bg-[#171717] border border-neutral-200 dark:border-neutral-800 rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] sm:max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-neutral-200 dark:border-neutral-800">
          <h3 className="text-sm font-bold text-neutral-900 dark:text-white">افزودن فایل به پروژه</h3>
          <button onClick={onClose} disabled={busy || connecting} className="w-8 h-8 rounded-lg flex items-center justify-center text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-30">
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
            <div className="text-center py-8">
              <HardDrive className="w-10 h-10 text-neutral-400 mx-auto mb-3" />
              <p className="text-sm font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                {driveConnected ? 'انتخاب فایل از Google Drive' : 'اتصال به Google Drive'}
              </p>
              <p className="text-[11px] text-neutral-500 mb-4">
                {driveConnected ? 'فایل‌های مورد نظر خود را انتخاب کنید.' : 'برای وارد کردن فایل‌ها، دسترسی خواندنی بگیرید.'}
              </p>
              <button onClick={handleDriveAction} disabled={connecting || pickerLoading}
                className="px-5 py-2.5 rounded-xl bg-brand-cobalt hover:bg-brand-cobaltHover text-white text-xs font-bold disabled:opacity-50 inline-flex items-center gap-2">
                {(connecting || pickerLoading) && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <HardDrive className="w-4 h-4" />
                {driveConnected ? 'انتخاب از Google Drive' : 'اتصال به Google Drive'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
