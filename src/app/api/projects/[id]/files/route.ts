import { NextRequest, NextResponse } from 'next/server';
import { createClient as createServer } from '@/lib/supabase/server';
import { createClient as createAdmin } from '@supabase/supabase-js';
import { extractText } from '@/lib/extract';
import { geminiSummarizeFile, geminiSummarizeImage, geminiProjectSummary } from '@/lib/gemini';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: projectId } = await params;
    const supa = await createServer();
    const { data: { user } } = await supa.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const admin = createAdmin(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

    // Verify project ownership
    const { data: project } = await admin.from('projects').select('id').eq('id', projectId).eq('user_id', user.id).maybeSingle();
    if (!project) return NextResponse.json({ error: 'not found' }, { status: 404 });

    const formData = await req.formData();
    const file = formData.get('file') as File;
    if (!file) return NextResponse.json({ error: 'فایلی انتخاب نشد' }, { status: 400 });
    if (file.size > 25 * 1024 * 1024) return NextResponse.json({ error: 'حداکثر ۲۵ مگابایت' }, { status: 413 });

    const buffer = Buffer.from(await file.arrayBuffer());
    const ext = file.name.split('.').pop() || 'bin';
    const storagePath = `${user.id}/${projectId}/${Date.now()}-${crypto.randomUUID()}.${ext}`;

    const { error: upErr } = await admin.storage.from('project-files')
      .upload(storagePath, buffer, { contentType: file.type, upsert: false });
    if (upErr) return NextResponse.json({ error: upErr.message }, { status: 500 });

    const { data: urlData } = admin.storage.from('project-files').getPublicUrl(storagePath);

    // Extract text + summarize
    let extracted = '';
    let summary = '';
    try {
      const ex = await extractText(buffer, file.type, file.name);
      extracted = ex.text;
      if (ex.needsVision && ex.base64) {
        const r = await geminiSummarizeImage(ex.mimeType, ex.base64, file.name);
        summary = r.summary;
        extracted = r.description;
      } else if (ex.text) {
        summary = await geminiSummarizeFile(ex.text, file.name);
      } else {
        summary = `فایل «${file.name}» بارگذاری شد، اما محتوای متنی آن قابل استخراج خودکار نبود.`;
      }
    } catch (e: any) {
      summary = `فایل «${file.name}» بارگذاری شد (خطا در پردازش خودکار: ${e?.message || 'نامشخص'}).`;
    }

    const { data: pf, error: pfErr } = await admin.from('project_files').insert({
      project_id: projectId,
      user_id: user.id,
      file_name: file.name,
      file_path: storagePath,
      file_type: ext,
      file_size: file.size,
      mime_type: file.type,
      extracted_text: extracted || null,
      summary,
      status: 'ready',
      source: 'upload',
    }).select().single();
    if (pfErr) return NextResponse.json({ error: pfErr.message }, { status: 500 });

    // System message in chat
    const sysMsgContent = `📎 فایل «${file.name}» اضافه شد.\n\n${summary}`;
    const { data: sysMsg } = await admin.from('project_messages').insert({
      project_id: projectId,
      role: 'system',
      content: sysMsgContent,
    }).select().single();

    // Regenerate project summary
    const { data: allFiles } = await admin.from('project_files')
      .select('file_name, summary, extracted_text')
      .eq('project_id', projectId);
    let newProjSummary = '';
    try { newProjSummary = await geminiProjectSummary(allFiles || []); } catch {}
    await admin.from('projects').update({
      summary: newProjSummary || null,
      summary_updated_at: new Date().toISOString(),
      last_message_at: new Date().toISOString(),
    }).eq('id', projectId);

    return NextResponse.json({
      file: { ...pf, public_url: urlData.publicUrl },
      systemMessage: sysMsg,
      projectSummary: newProjSummary,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'err' }, { status: 500 });
  }
}
