import { createClient } from '@/lib/supabase/server';
import { redirect, notFound } from 'next/navigation';
import { ProjectChatClient } from './ProjectChatClient';

export default async function ProjectChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supa = await createClient();
  const { data: { user } } = await supa.auth.getUser();
  if (!user) redirect('/login');

  const { data: project } = await supa.from('projects').select('*').eq('id', id).eq('user_id', user.id).maybeSingle();
  if (!project) notFound();

  const { data: files } = await supa.from('project_files')
    .select('*').eq('project_id', id).order('added_at', { ascending: true });

  const { data: messages } = await supa.from('project_messages')
    .select('id, role, content, created_at').eq('project_id', id).order('created_at', { ascending: true });

  // Available chats for import — only ones with files
  const { data: chats } = await supa.from('chats')
    .select('id, title, file_name, page_count, file_path')
    .not('file_path', 'is', null)
    .order('updated_at', { ascending: false })
    .limit(50);

  // Attach public URLs to files
  const filesWithUrl = (files || []).map(f => {
    const { data } = supa.storage.from('project-files').getPublicUrl(f.file_path);
    return { ...f, public_url: data?.publicUrl || null };
  });

  return (
    <ProjectChatClient
      project={{ id: project.id, name: project.name, summary: project.summary ?? null }}
      initialFiles={filesWithUrl}
      initialMessages={messages ?? []}
      availableChats={(chats || []).map(c => ({ id: c.id, title: c.title, file_name: c.file_name, page_count: c.page_count }))}
    />
  );
}
