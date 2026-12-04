import { NextRequest, NextResponse } from 'next/server';
import { createClient as createServer } from '@/lib/supabase/server';
import { createClient as createAdmin } from '@supabase/supabase-js';
import { makeOAuthClient } from '@/lib/google-drive';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const origin = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.docwize.site';
  const code = req.nextUrl.searchParams.get('code');
  const projectId = req.nextUrl.searchParams.get('state');
  const err = req.nextUrl.searchParams.get('error');

  const fail = (reason: string) => NextResponse.redirect(`${origin}/oauth/drive-complete?error=${reason}`);

  if (err) return fail('google_error');
  if (!code || !projectId) return fail('missing_params');

  try {
    const supa = await createServer();
    const { data: { user } } = await supa.auth.getUser();
    if (!user) return fail('unauthorized');

    const oauth = makeOAuthClient();
    const { tokens } = await oauth.getToken(code);
    if (!tokens.refresh_token) return fail('no_refresh');

    const admin = createAdmin(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
    await admin.from('project_drive_tokens').upsert({
      project_id: projectId,
      user_id: user.id,
      refresh_token: tokens.refresh_token,
      access_token: tokens.access_token || null,
      token_expires_at: tokens.expiry_date ? new Date(tokens.expiry_date).toISOString() : null,
      updated_at: new Date().toISOString(),
    });

    return NextResponse.redirect(`${origin}/oauth/drive-complete`);
  } catch (e: any) {
    console.error('[Drive callback]', e?.message);
    return fail('token_exchange_failed');
  }
}
