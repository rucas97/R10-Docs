'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Briefcase, Plus, Search, FolderKanban, MessageSquare, Trash2 } from 'lucide-react';

type Project = { id: string; name: string; created_at: string; updated_at: string };

export function ProjectsClient({ initialProjects }: { initialProjects: Project[] }) {
  const router = useRouter();
  const [projects, setProjects] = useState(initialProjects);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);

  const filtered = projects.filter(p => p.name.toLowerCase().includes(query.toLowerCase()));

  const create = async () => {
    const name = prompt('نام پروژه جدید:');
    if (!name?.trim()) return;
    setBusy(true);
    const res = await fetch('/api/projects', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name.trim() }),
    });
    setBusy(false);
    if (res.ok) {
      const data = await res.json();
      setProjects(p => [data.project, ...p]);
    } else alert('ایجاد ناموفق');
  };

  const del = async (id: string, name: string) => {
    if (!confirm(`پروژه «${name}» حذف شود؟`)) return;
    const res = await fetch(`/api/projects/${id}`, { method: 'DELETE' });
    if (res.ok) setProjects(p => p.filter(x => x.id !== id));
    else alert('حذف ناموفق');
  };

  return (
    <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 dark:text-white mb-1">پروژه‌های من</h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">مدیریت، سازماندهی و گفتگو با مجموعه‌ای از اسناد مرتبط.</p>
        </div>
        <button onClick={create} disabled={busy}
          className="flex items-center justify-center gap-2 px-6 py-3 bg-gold-500 hover:bg-gold-600 text-black font-bold text-sm rounded-xl transition shadow-sm disabled:opacity-50">
          <Plus className="w-4 h-4" /> ایجاد پروژه جدید
        </button>
      </div>

      <div className="bg-white dark:bg-[#1E1E1E] border border-neutral-200 dark:border-neutral-700 rounded-2xl p-5 flex items-center justify-between shadow-sm mb-8 w-full max-w-md">
        <div className="flex items-center gap-6">
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-neutral-500 mb-1">کل پروژه‌ها</span>
            <span className="text-2xl font-black text-neutral-900 dark:text-white">{projects.length}</span>
          </div>
          <div className="w-px h-10 bg-neutral-200 dark:bg-neutral-700" />
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-neutral-500 mb-1">تعداد فایل‌ها</span>
            <span className="text-2xl font-black text-neutral-900 dark:text-white">۰</span>
          </div>
        </div>
        <div className="w-12 h-12 rounded-xl bg-brand-cobalt/10 dark:bg-brand-blue/10 text-brand-cobalt dark:text-brand-blue flex items-center justify-center">
          <Briefcase className="w-6 h-6" />
        </div>
      </div>

      <div className="flex mb-6">
        <div className="relative w-full md:max-w-md">
          <Search className="absolute right-3 top-3 w-4 h-4 text-neutral-400" />
          <input type="text" value={query} onChange={e => setQuery(e.target.value)}
            placeholder="جستجو در نام پروژه‌ها..."
            className="w-full bg-white dark:bg-[#1E1E1E] border border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-white text-sm rounded-xl pr-10 pl-4 py-2.5 outline-none focus:border-brand-cobalt dark:focus:border-neutral-500 transition shadow-sm" />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-[#1E1E1E] border border-dashed border-neutral-300 dark:border-neutral-700 rounded-2xl">
          <FolderKanban className="w-12 h-12 text-neutral-400 mx-auto mb-3" />
          <p className="text-sm text-neutral-500 mb-4">{query ? 'نتیجه‌ای یافت نشد.' : 'هنوز پروژه‌ای نساخته‌اید.'}</p>
          {!query && <button onClick={create} className="px-5 py-2.5 rounded-xl bg-gold-500 text-black text-xs font-bold">ایجاد پروژه اول</button>}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map(p => (
            <div key={p.id} className="bg-white dark:bg-[#1E1E1E] border border-neutral-300 dark:border-neutral-700 rounded-2xl p-5 flex flex-col hover:border-brand-cobalt dark:hover:border-brand-blue transition">
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-full bg-brand-cobalt/10 text-brand-cobalt dark:text-brand-blue flex items-center justify-center">
                  <FolderKanban className="w-5 h-5" />
                </div>
                <button onClick={() => del(p.id, p.name)} className="w-8 h-8 rounded-lg flex items-center justify-center text-neutral-400 hover:text-rose-500 transition">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <h3 className="text-base font-bold text-neutral-900 dark:text-white mb-1 truncate">{p.name}</h3>
              <p className="text-xs text-neutral-500 mb-5">۰ فایل • ایجاد {new Date(p.created_at).toLocaleDateString('fa-IR')}</p>
              <div className="mt-auto pt-4 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
                <span className="text-xs text-neutral-500 flex items-center gap-1.5"><MessageSquare className="w-3.5 h-3.5" /> ۰ گفتگو</span>
                <Link href={`/projects/${p.id}`} className="px-4 py-2 rounded-lg bg-gold-500 text-black text-xs font-bold hover:bg-gold-600 transition">
                  ورود به پروژه
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
