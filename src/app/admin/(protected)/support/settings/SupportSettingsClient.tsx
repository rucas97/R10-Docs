'use client';
import { useState } from 'react';
import { Save, Loader2, CheckCircle } from 'lucide-react';

const DAYS = [
  { key: 'sat', label: 'شنبه' }, { key: 'sun', label: 'یکشنبه' }, { key: 'mon', label: 'دوشنبه' },
  { key: 'tue', label: 'سه‌شنبه' }, { key: 'wed', label: 'چهارشنبه' }, { key: 'thu', label: 'پنجشنبه' },
  { key: 'fri', label: 'جمعه' },
];

export function SupportSettingsClient({ initial }: { initial: any }) {
  const [isOnline, setIsOnline] = useState<boolean>(!!initial.is_online);
  const [days, setDays] = useState<string[]>(initial.work_days ?? ['sat','sun','mon','tue','wed','thu']);
  const [start, setStart] = useState<string>((initial.work_start_time ?? '09:00').slice(0,5));
  const [end, setEnd] = useState<string>((initial.work_end_time ?? '18:00').slice(0,5));
  const [offlineMsg, setOfflineMsg] = useState(initial.offline_message ?? 'در حال حاضر آفلاین هستیم. پیام خود را بگذارید.');
  const [saving, setSaving] = useState(false);
  const [ok, setOk] = useState(false);

  const toggleDay = (k: string) => setDays(d => d.includes(k) ? d.filter(x => x !== k) : [...d, k]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true); setOk(false);
    const res = await fetch('/api/admin/support/settings', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        is_online: isOnline, work_days: days,
        work_start_time: start, work_end_time: end,
        offline_message: offlineMsg,
      }),
    });
    setSaving(false);
    if (res.ok) { setOk(true); setTimeout(() => setOk(false), 3000); }
    else alert('خطا در ذخیره');
  };

  return (
    <form onSubmit={save} className="max-w-xl space-y-6">
      <h1 className="text-2xl font-black text-white">تنظیمات پشتیبانی</h1>

      <div className="bg-[#171717] border border-[#333] rounded-2xl p-6 space-y-5">
        <label className="flex items-center justify-between">
          <div>
            <p className="text-sm font-bold text-white mb-1">وضعیت پشتیبانی</p>
            <p className="text-xs text-neutral-500">اگر خاموش باشد، ویجت همیشه آفلاین نشان می‌دهد.</p>
          </div>
          <button type="button" onClick={() => setIsOnline(v => !v)}
            className={`relative w-12 h-6 rounded-full transition ${isOnline ? 'bg-emerald-500' : 'bg-neutral-700'}`}>
            <span className={`absolute top-0.5 ${isOnline ? 'right-0.5' : 'right-6'} w-5 h-5 rounded-full bg-white transition-all`} />
          </button>
        </label>

        <div>
          <p className="text-sm font-bold text-white mb-2">روزهای فعال</p>
          <div className="grid grid-cols-4 gap-1.5">
            {DAYS.map(d => (
              <button key={d.key} type="button" onClick={() => toggleDay(d.key)}
                className={`py-2 rounded-lg text-xs font-bold transition ${days.includes(d.key) ? 'bg-brand-cobalt text-white' : 'bg-[#0A0A0A] text-neutral-400 border border-[#333]'}`}>
                {d.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-neutral-400 mb-2">ساعت شروع</label>
            <input type="time" value={start} onChange={e => setStart(e.target.value)}
              className="w-full bg-[#0A0A0A] border border-[#333] rounded-xl px-3 py-2.5 text-white outline-none focus:border-gold-500" dir="ltr" />
          </div>
          <div>
            <label className="block text-xs text-neutral-400 mb-2">ساعت پایان</label>
            <input type="time" value={end} onChange={e => setEnd(e.target.value)}
              className="w-full bg-[#0A0A0A] border border-[#333] rounded-xl px-3 py-2.5 text-white outline-none focus:border-gold-500" dir="ltr" />
          </div>
        </div>

        <div>
          <label className="block text-xs text-neutral-400 mb-2">پیام حالت آفلاین</label>
          <textarea value={offlineMsg} onChange={e => setOfflineMsg(e.target.value)} rows={3}
            className="w-full bg-[#0A0A0A] border border-[#333] rounded-xl px-3 py-2.5 text-white text-sm outline-none focus:border-gold-500 resize-none" />
        </div>
      </div>

      {ok && (
        <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold">
          <CheckCircle className="w-4 h-4" /> ذخیره شد
        </div>
      )}

      <button type="submit" disabled={saving}
        className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-gold-500 hover:bg-gold-600 text-black font-bold text-sm disabled:opacity-50">
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
        ذخیره تنظیمات
      </button>
    </form>
  );
}
