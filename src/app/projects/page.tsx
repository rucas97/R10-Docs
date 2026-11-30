import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { AppHeader } from '@/components/layout/AppHeader';
import { ProjectsClient } from './ProjectsClient';

export default async function ProjectsPage() {
  const supa = await createClient();
  const { data: { user } } = await supa.auth.getUser();
  if (!user) redirect('/login');
  const { data: projects } = await supa.from('projects').select('*').eq('user_id', user.id).order('updated_at', { ascending: false });
  return (
    <div className="bg-surface-canvas dark:bg-surface-canvasDark min-h-screen flex flex-col">
      <AppHeader email={user.email || ''} />
      <ProjectsClient initialProjects={projects ?? []} />
    </div>
  );
}
