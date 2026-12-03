import { NextResponse } from 'next/server';
import { getRedirectUri } from '@/lib/google-drive';

export const runtime = 'nodejs';

export async function GET() {
  return NextResponse.json({
    redirect_uri: getRedirectUri(),
    next_public_site_url: process.env.NEXT_PUBLIC_SITE_URL || null,
    explicit_override: process.env.GOOGLE_DRIVE_REDIRECT_URI || null,
    client_id_prefix: (process.env.GOOGLE_DRIVE_CLIENT_ID || '').slice(0, 20) + '...',
    groq_model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile (default)',
    gemini_model: process.env.GEMINI_MODEL || 'gemini-3.8-flash (default)',
  });
}
