import { NextRequest, NextResponse } from 'next/server';
import { createClient as createServer } from '@/lib/supabase/server';
import { createClient as createAdmin } from '@supabase/supabase-js';
import { extractText } from '@/lib/extract';
import { geminiSummarizeFile, geminiProjectSummary } from '@/lib/gemini';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: projectId } = await params;
    const supa = await createServer();
    const { data: { user } } = await supa.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { chat_id } = await req.json();
    if (!chat_id) return NextResponse.json({ error: 'chat_id لازم است' }, { status: 400 });

    const admin = createAdmin(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
    const { data: project } = await admin.from('projects').select('id').eq('id', projectId).eq('user_id', user.id).maybeSingle();
    if (!project) return NextResponse.json({ error: 'not found' }, { status: 404 });

    const { data: chat } = await admin.from('chats').select('*').eq('id', chat_id).maybeSingle();
    if (!chat) return NextResponse.json({ error: 'chat not found' }, { status: 404 });

    // Try to get text from page_texts first (fastest, no re-extraction)
    let extracted = '';
    let summary = '';
    let fileName = chat.file_name || chat.title || 'document';
    let fileSize = 0;
    let mimeType = 'application/pdf';
    let fileType = 'pdf';
    let copiedPath = '';

    if (Array.isArray(chat.page_texts) && chat.page_texts.length > 0) {
      extracted = chat.page_texts.join('\n\n');
    }

    // Try to copy file from chats bucket to project-files
    const sourcePath = chat.file_path;
    if (sourcePath) {
      const buckets = ['pdfs', 'chats', 'documents', 'project-files'];
      for (const b of buckets) {
        try {
          const { data: blob } = await admin.storage.from(b).download(sourcePath);
          if (blob) {
            const buffer = Buffer.from(await blob.arrayBuffer());
            fileSize = buffer.length;
            copiedPath = `${user.id}/${projectId}/${Date.now()}-${crypto.randomUUID()}.pdf`;
            await admin.storage.from('project-files').upload(copiedPath, buffer, { contentType: 'application/pdf' });
            if (!extracted) {
              const ex = await extractText(buffer, 'application/pdf', fileName);
              extracted = ex.text;
            }
            break;
          }
        } catch {}
      }
    }

    if (!copiedPath) copiedPath = `${user.id}/${projectId}/missing-${Date.now()}.pdf`;

    if (extracted) {
      try { summary = await geminiSummarizeFile(extracted, fileName); } catch {}
    }
    if (!summary) summary = `فایل «${fileName}» از گفتگوی قبلی به پروژه اضافه شد.`;

    const { data: pf, error: pfErr } = await admin.from('project_files').insert({
      project_id: projectId,
      user_id: user.id,
      file_name: fileName,
      file_path: copiedPath,
      file_type: fileType,
      file_size: fileSize,
      mime_type: mimeType,
      extracted_text: extracted || null,
      summary,
      status: 'ready',
      source: 'chat',
      source_chat_id: chat_id,
    }).select().single();
    if (pfErr) return NextResponse.json({ error: pfErr.message }, { status: 500 });

    const sysMsgContent = `📎 فایل «${fileName}» از گفتگوی «${chat.title}» به پروژه اضافه شد.\n\n${summary}`;
    const { data: sysMsg } = await admin.from('project_messages').insert({
      project_id: projectId,
      role: 'system',
      content: sysMsgContent,
    }).select().single();

    const { data: allFiles } = await admin.from('project_files')
      .select('file_name, summary, extracted_text').eq('project_id', projectId);
    let newProjSummary = '';
    try { newProjSummary = await geminiProjectSummary(allFiles || []); } catch {}
    await admin.from('projects').update({
      summary: newProjSummary || null,
      summary_updated_at: new Date().toISOString(),
      last_message_at: new Date().toISOString(),
    }).eq('id', projectId);

    const { data: urlData } = admin.storage.from('project-files').getPublicUrl(copiedPath);
    return NextResponse.json({
      file: { ...pf, public_url: urlData.publicUrl },
      systemMessage: sysMsg,
      projectSummary: newProjSummary,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'err' }, { status: 500 });
  }
}
