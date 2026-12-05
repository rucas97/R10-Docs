import { NextRequest, NextResponse } from 'next/server';
import { createClient as createServer } from '@/lib/supabase/server';
import { createClient as createAdmin } from '@supabase/supabase-js';
import { downloadDriveFile } from '@/lib/google-drive';
import { extractText } from '@/lib/extract';
import { geminiSummarizeFile, geminiSummarizeImage, geminiProjectSummary } from '@/lib/gemini';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: projectId } = await params;
    const supa = await createServer();
    const { data: { user } } = await supa.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { fileId, fileName, mimeType } = await req.json();
    if (!fileId) return NextResponse.json({ error: 'fileId required' }, { status: 400 });

    const admin = createAdmin(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
    
    // Verify project exists and belongs to user
    const { data: proj } = await admin.from('projects').select('id').eq('id', projectId).eq('user_id', user.id).maybeSingle();
    if (!proj) return NextResponse.json({ error: 'پروژه یافت نشد' }, { status: 404 });

    const { data: tok } = await admin.from('project_drive_tokens')
      .select('refresh_token').eq('project_id', projectId).eq('user_id', user.id).maybeSingle();
    if (!tok?.refresh_token) return NextResponse.json({ error: 'اتصال به درایو منقضی شده. لطفاً دوباره متصل شوید.' }, { status: 400 });

    let downloadRes;
    try {
      downloadRes = await downloadDriveFile(tok.refresh_token, fileId, mimeType || 'application/octet-stream');
    } catch (err: any) {
      console.error('[Drive Import] Google API Error:', err.message);
      return NextResponse.json({ error: `خطای گوگل: ${err.message}` }, { status: 500 });
    }

    const { buffer, mime, name: downloadedName } = downloadRes;
    const finalName = downloadedName || fileName || `drive-file-${fileId}`;
    const ext = finalName.split('.').pop() || (mime === 'application/pdf' ? 'pdf' : 'bin');

    const storagePath = `${user.id}/${projectId}/${Date.now()}-${crypto.randomUUID()}.${ext}`;
    const { error: upErr } = await admin.storage.from('project-files')
      .upload(storagePath, buffer, { contentType: mime, upsert: false });
    if (upErr) return NextResponse.json({ error: upErr.message }, { status: 500 });

    const { data: urlData } = admin.storage.from('project-files').getPublicUrl(storagePath);

    let extracted = '';
    let summary = '';
    try {
      const ex = await extractText(buffer, mime, finalName);
      extracted = ex.text;
      if (ex.needsVision && ex.base64) {
        const r = await geminiSummarizeImage(ex.mimeType, ex.base64, finalName);
        summary = r.summary;
        extracted = r.text;
      } else if (ex.text) {
        summary = await geminiSummarizeFile(ex.text, finalName);
      } else {
        summary = `فایل «${finalName}» از گوگل درایو اضافه شد.`;
      }
    } catch {
      summary = `فایل «${finalName}» از گوگل درایو اضافه شد.`;
    }

    const { data: pf, error: pfErr } = await admin.from('project_files').insert({
      project_id: projectId,
      user_id: user.id,
      file_name: finalName,
      file_path: storagePath,
      file_type: ext,
      file_size: buffer.length,
      mime_type: mime,
      extracted_text: extracted || null,
      summary,
      status: 'ready',
      source: 'drive',
    }).select().single();
    if (pfErr) return NextResponse.json({ error: pfErr.message }, { status: 500 });

    const sysMsgContent = `📎 فایل «${finalName}» از گوگل درایو اضافه شد.\n\n${summary}`;
    const { data: sysMsg } = await admin.from('project_messages').insert({
      project_id: projectId, role: 'system', content: sysMsgContent,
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

    return NextResponse.json({
      file: { ...pf, public_url: urlData.publicUrl },
      systemMessage: sysMsg,
      projectSummary: newProjSummary,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'err' }, { status: 500 });
  }
}
