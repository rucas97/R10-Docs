import { NextRequest, NextResponse } from 'next/server';
import { createClient as createServer } from '@/lib/supabase/server';
import { makeOAuthClient, DRIVE_SCOPE } from '@/lib/google-drive';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  try {
    const supa = await createServer();
    const { data: { user } } = await supa.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const projectId = req.nextUrl.searchParams.get('project_id');
    if (!projectId) return NextResponse.json({ error: 'project_id required' }, { status: 400 });

    const oauth = makeOAuthClient();
    const url = oauth.generateAuthUrl({
      access_type: 'offline',
      prompt: 'consent',
      scope: DRIVE_SCOPE,
      state: projectId,
    });

    return NextResponse.json({ url });
  } catch (e: any) {
    console.error('[Drive auth-url]', e?.message);
    return NextResponse.json({ error: e?.message || 'OAuth misconfigured' }, { status: 500 });
  }
}
