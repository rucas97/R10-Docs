import { NextRequest, NextResponse } from 'next/server';
import { createClient as createServer } from '@/lib/supabase/server';
import { createClient as createAdmin } from '@supabase/supabase-js';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  try {
    const projectId = req.nextUrl.searchParams.get('project_id');
    if (!projectId) return NextResponse.json({ connected: false });

    const supa = await createServer();
    const { data: { user } } = await supa.auth.getUser();
    if (!user) return NextResponse.json({ connected: false, error: 'unauthorized' });

    const admin = createAdmin(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
    const { data: tok } = await admin.from('project_drive_tokens')
      .select('refresh_token').eq('project_id', projectId).eq('user_id', user.id).maybeSingle();

    return NextResponse.json({ connected: !!tok?.refresh_token });
  } catch {
    return NextResponse.json({ connected: false });
  }
}
