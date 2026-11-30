import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createClient as createServer } from '@/lib/supabase/server';
import { createClient as createAdmin } from '@supabase/supabase-js';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const cookieStore = await cookies();
    const isAdmin = cookieStore.has('admin_session');
    const supa = await createServer();
    const { data: { user } } = await supa.auth.getUser();
    if (!isAdmin && !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const admin = createAdmin(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
    const formData = await req.formData();
    const file = formData.get('file') as File;
    if (!file) return NextResponse.json({ error: 'فایلی انتخاب نشد' }, { status: 400 });
    if (file.size > 10 * 1024 * 1024) return NextResponse.json({ error: 'حداکثر حجم فایل ۱۰ مگابایت است' }, { status: 413 });

    const ext = file.name.split('.').pop() || 'bin';
    const owner = isAdmin ? 'admin' : user!.id;
    const path = `${owner}/${Date.now()}-${crypto.randomUUID()}.${ext}`;

    const arrayBuf = await file.arrayBuffer();
    const { error: upErr } = await admin.storage
      .from('support-attachments')
      .upload(path, arrayBuf, { contentType: file.type, upsert: false });
    if (upErr) return NextResponse.json({ error: upErr.message }, { status: 500 });

    const { data: urlData } = admin.storage.from('support-attachments').getPublicUrl(path);
    return NextResponse.json({ url: urlData.publicUrl, name: file.name, type: file.type, size: file.size });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'خطا' }, { status: 500 });
  }
}
