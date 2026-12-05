import { NextRequest, NextResponse } from 'next/server';
import { createClient as createServer } from '@/lib/supabase/server';
import { createClient as createAdmin } from '@supabase/supabase-js';
import { geminiGeneralAnswer } from '@/lib/gemini';

export const runtime = 'nodejs';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: projectId } = await params;
    const supa = await createServer();
    const { data: { user } } = await supa.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { question } = await req.json();
    if (!question) return NextResponse.json({ error: 'سوال نامعتبر' }, { status: 400 });

    const admin = createAdmin(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
    
    let answer = '';
    try {
      answer = await geminiGeneralAnswer(question);
    } catch (e: any) {
      answer = `خطا در دریافت پاسخ: ${e.message}`;
    }

    // Save as a new assistant message
    const { data: msg } = await admin.from('project_messages').insert({
      project_id: projectId,
      role: 'assistant',
      content: `🌐 **پاسخ عمومی Docwize:**\n\n${answer}`
    }).select().single();

    return NextResponse.json({ message: msg });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'err' }, { status: 500 });
  }
}
