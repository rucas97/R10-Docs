import { NextRequest, NextResponse } from 'next/server';
import { createClient as createServer } from '@/lib/supabase/server';
import { createClient as createAdmin } from '@supabase/supabase-js';
import { listDriveFiles } from '@/lib/google-drive';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const supa = await createServer();
    const { data: { user } } = await supa.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const admin = createAdmin(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
    const { data: tok } = await admin.from('project_drive_tokens')
      .select('refresh_token').eq('project_id', id).eq('user_id', user.id).maybeSingle();
    if (!tok?.refresh_token) return NextResponse.json({ connected: false, files: [] });

    const files = await listDriveFiles(tok.refresh_token);
    return NextResponse.json({ connected: true, files });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'err', connected: false, files: [] }, { status: 200 });
  }
}
