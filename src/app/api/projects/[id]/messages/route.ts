import { NextRequest, NextResponse } from 'next/server';
import { createClient as createServer } from '@/lib/supabase/server';
import { createClient as createAdmin } from '@supabase/supabase-js';
import { geminiChat } from '@/lib/gemini';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: projectId } = await params;
    const supa = await createServer();
    const { data: { user } } = await supa.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const text = String(body.content || '').trim();
    const attUrl = body.attachment_url || null;
    if (!text && !attUrl) return NextResponse.json({ error: 'پیام خالی' }, { status: 400 });

    const admin = createAdmin(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
    const { data: project } = await admin.from('projects').select('id').eq('id', projectId).eq('user_id', user.id).maybeSingle();
    if (!project) return NextResponse.json({ error: 'not found' }, { status: 404 });

    const { data: userMsg, error: umErr } = await admin.from('project_messages').insert({
      project_id: projectId,
      user_id: user.id,
      role: 'user',
      content: text,
      attachment_url: attUrl,
      attachment_name: body.attachment_name || null,
      attachment_type: body.attachment_type || null,
      attachment_size: body.attachment_size || null,
    }).select().single();
    if (umErr) return NextResponse.json({ error: umErr.message }, { status: 500 });

    // If the user attached a file, auto-import it as a project file too
    if (attUrl && body.attachment_name) {
      try {
        const { data: existing } = await admin.from('project_files')
          .select('id').eq('project_id', projectId).eq('file_path', attUrl).maybeSingle();
        if (!existing) {
          await admin.from('project_files').insert({
            project_id: projectId,
            user_id: user.id,
            file_name: body.attachment_name,
            file_path: attUrl,
            file_type: (body.attachment_name.split('.').pop() || '').toLowerCase(),
            file_size: body.attachment_size || 0,
            mime_type: body.attachment_type || null,
            status: 'ready',
            source: 'upload',
          });
        }
      } catch {}
    }

    const { data: files } = await admin.from('project_files')
      .select('file_name, summary, extracted_text').eq('project_id', projectId);

    let fileCtx = '';
    let total = 0;
    for (const f of files || []) {
      const b = f.extracted_text || f.summary || '';
      if (!b) continue;
      const chunk = b.slice(0, 25000);
      if (total + chunk.length > 250000) break;
      fileCtx += `\n--- فایل: ${f.file_name} ---\n${chunk}\n`;
      total += chunk.length;
    }

    const { data: recent } = await admin.from('project_messages')
      .select('role, content, created_at').eq('project_id', projectId)
      .neq('role', 'system').order('created_at', { ascending: false }).limit(20);
    const history = (recent || []).reverse().map(m => ({ role: m.role as 'user' | 'assistant', content: m.content }));

    let assistantText = '';
    try { assistantText = await geminiChat(history, fileCtx); }
    catch (e: any) { assistantText = `خطا در پردازش: ${e?.message || 'نامشخص'}`; }
    if (!assistantText) assistantText = 'پاسخی دریافت نشد. لطفاً دوباره تلاش کنید.';

    const { data: asstMsg } = await admin.from('project_messages').insert({
      project_id: projectId, role: 'assistant', content: assistantText,
    }).select().single();

    await admin.from('projects').update({ last_message_at: new Date().toISOString() }).eq('id', projectId);

    return NextResponse.json({ userMessage: userMsg, assistantMessage: asstMsg });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'err' }, { status: 500 });
  }
}
