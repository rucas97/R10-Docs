import { NextRequest, NextResponse } from 'next/server';
import { createClient as createServer } from '@/lib/supabase/server';
import { createClient as createAdmin } from '@supabase/supabase-js';
import { makeOAuthClient } from '@/lib/google-drive';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  try {
    const projectId = req.nextUrl.searchParams.get('project_id');
    if (!projectId) return NextResponse.json({ error: 'project_id required' }, { status: 400 });

    const supa = await createServer();
    const { data: { user } } = await supa.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const admin = createAdmin(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
    const { data: tok } = await admin.from('project_drive_tokens')
      .select('refresh_token').eq('project_id', projectId).eq('user_id', user.id).maybeSingle();

    if (!tok?.refresh_token) {
      return NextResponse.json({ error: 'disconnected', disconnected: true }, { status: 400 });
    }

    const oauth = makeOAuthClient();
    oauth.setCredentials({ refresh_token: tok.refresh_token });
    
    try {
      const { credentials } = await oauth.refreshAccessToken();
      return NextResponse.json({ access_token: credentials.access_token });
    } catch (refreshErr: any) {
      // If Google says invalid_grant, the user revoked access. Clean up the DB and tell frontend to reconnect.
      if (refreshErr.message?.includes('invalid_grant') || refreshErr.response?.data?.error === 'invalid_grant') {
        console.warn('[Drive] Revoked token detected. Clearing DB.');
        await admin.from('project_drive_tokens').delete().eq('project_id', projectId).eq('user_id', user.id);
        return NextResponse.json({ error: 'disconnected', disconnected: true }, { status: 401 });
      }
      throw refreshErr;
    }
  } catch (e: any) {
    console.error('[get-access-token]', e?.message);
    return NextResponse.json({ error: e?.message || 'Token refresh failed' }, { status: 500 });
  }
}
