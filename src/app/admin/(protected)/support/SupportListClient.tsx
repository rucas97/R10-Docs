'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { MessageCircle, Clock } from 'lucide-react';

function relTime(iso: string) {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return 'همین الان';
  if (m < 60) return `${m} دقیقه پیش`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} ساعت پیش`;
  return `${Math.floor(h / 24)} روز پیش`;
}

export function SupportListClient({ initial }: { initial: any[] }) {
  const [convs, setConvs] = useState(initial);

  useEffect(() => {
    const poll = async () => {
      const res = await fetch('/api/admin/support/conversations');
      if (res.ok) setConvs((await res.json()).conversations ?? []);
    };
    const id = setInterval(poll, 5000);
    return () => clearInterval(id);
  }, []);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-black text-white mb-1">پشتیبانی زنده</h1>
          <p className="text-xs text-neutral-500">مدیریت گفتگوهای آنلاین کاربران</p>
        </div>
        <Link href="/admin/support/settings" className="px-4 py-2 rounded-xl bg-gold-500 hover:bg-gold-600 text-black text-xs font-bold">
          تنظیمات پشتیبانی
        </Link>
      </div>

      {convs.length === 0 ? (
        <div className="text-center py-16 text-neutral-500 text-sm">هیچ گفتگویی وجود ندارد.</div>
      ) : (
        <div className="space-y-2">
          {convs.map(c => (
            <Link key={c.id} href={`/admin/support/${c.id}`}
              className="flex items-center justify-between gap-4 bg-[#171717] border border-[#333] hover:border-gold-500 rounded-2xl p-4 transition">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full bg-neutral-800 flex items-center justify-center shrink-0">
                  <MessageCircle className="w-5 h-5 text-neutral-400" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white truncate">{c.user_email || c.user_phone || c.user_id.slice(0, 12)}</p>
                  <p className="text-xs text-neutral-500 truncate">{c.last_message_preview || '—'}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                {c.unread_for_admin && <span className="w-2 h-2 rounded-full bg-gold-500" />}
                <span className="text-[10px] text-neutral-500 flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {relTime(c.last_message_at)}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
