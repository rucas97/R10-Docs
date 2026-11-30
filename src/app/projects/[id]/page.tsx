import { createClient } from '@/lib/supabase/server';
import { redirect, notFound } from 'next/navigation';
import { AppHeader } from '@/components/layout/AppHeader';
import Link from 'next/link';
import { ArrowRight, FolderKanban } from 'lucide-react';

export default async function ProjectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supa = await createClient();
  const { data: { user } } = await supa.auth.getUser();
  if (!user) redirect('/login');
  const { data: project } = await supa.from('projects').select('*').eq('id', id).eq('user_id', user.id).maybeSingle();
  if (!project) notFound();

  return (
    <div className="bg-surface-canvas dark:bg-surface-canvasDark min-h-screen flex flex-col">
      <AppHeader email={user.email || ''} />
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 py-10">
        <Link href="/projects" className="inline-flex items-center gap-2 text-sm font-bold text-neutral-500 hover:text-neutral-900 dark:hover:text-white mb-6">
          <ArrowRight className="w-4 h-4" /> بازگشت به پروژه‌ها
        </Link>
        <div className="bg-white dark:bg-[#1E1E1E] border border-neutral-200 dark:border-neutral-700 rounded-3xl p-8 text-center">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-brand-cobalt/10 text-brand-cobalt dark:text-brand-blue flex items-center justify-center mb-4">
            <FolderKanban className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black text-neutral-900 dark:text-white mb-2">{project.name}</h1>
          <p className="text-xs text-neutral-500 mb-6">ایجاد: {new Date(project.created_at).toLocaleDateString('fa-IR')}</p>
          <div className="bg-neutral-50 dark:bg-[#0A0A0A] rounded-2xl p-6 border border-neutral-200 dark:border-neutral-800">
            <p className="text-sm text-neutral-500">افزودن اسناد به پروژه به‌زودی فعال می‌شود.</p>
          </div>
        </div>
      </main>
    </div>
  );
}
