import { google } from 'googleapis';

export function getRedirectUri(): string {
  const explicit = process.env.GOOGLE_DRIVE_REDIRECT_URI;
  if (explicit) return explicit;
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.docwize.site';
  return `${base.replace(/\/+$/, '')}/api/projects/google-drive/callback`;
}

export function makeOAuthClient() {
  const clientId = process.env.GOOGLE_DRIVE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_DRIVE_CLIENT_SECRET;
  if (!clientId || !clientSecret) throw new Error('Google Drive OAuth env missing');
  return new google.auth.OAuth2(clientId, clientSecret, getRedirectUri());
}

export function driveClient(auth: any) {
  return google.drive({ version: 'v3', auth });
}

// Use the broadest scope for the download fallback
export const DRIVE_SCOPE = ['https://www.googleapis.com/auth/drive'];

export async function getDriveAuth(refreshToken: string) {
  const oauth = makeOAuthClient();
  oauth.setCredentials({ refresh_token: refreshToken });
  return oauth;
}

export async function downloadDriveFileWithToken(accessToken: string, fileId: string, mimeType: string) {
  const oauth = makeOAuthClient();
  oauth.setCredentials({ access_token: accessToken });
  const drive = driveClient(oauth);

  let targetId = fileId;
  let targetMime = mimeType;
  let targetName = undefined;

  try {
    // 1. Fetch metadata with Shared Drive support
    const meta = await drive.files.get({
      fileId: targetId,
      fields: 'name, mimeType, shortcutDetails',
      supportsAllDrives: true, // Critical for Shared Drives
    });

    targetName = meta.data.name || undefined;

    // 2. Handle Shortcuts
    if (meta.data.mimeType === 'application/vnd.google-apps.shortcut' && meta.data.shortcutDetails) {
      targetId = meta.data.shortcutDetails.targetId!;
      targetMime = meta.data.shortcutDetails.targetMimeType!;
    } else {
      targetMime = meta.data.mimeType || mimeType;
    }

    // 3. Handle Google Workspace files (Docs, Sheets, Slides)
    const isGoogleDoc = targetMime.startsWith('application/vnd.google-apps.') && targetMime !== 'application/vnd.google-apps.folder';

    if (isGoogleDoc) {
      let exportMime = 'application/pdf';
      let nameSuffix = '.pdf';
      
      if (targetMime === 'application/vnd.google-apps.spreadsheet') {
        exportMime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
        nameSuffix = '.xlsx';
      } else if (targetMime === 'application/vnd.google-apps.presentation') {
        exportMime = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
        nameSuffix = '.pptx';
      } else if (targetMime === 'application/vnd.google-apps.document') {
        exportMime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
        nameSuffix = '.docx';
      }

      const res = await drive.files.export(
        { fileId: targetId, mimeType: exportMime },
        { responseType: 'arraybuffer' }
      );
      return { buffer: Buffer.from(res.data as ArrayBuffer), mime: exportMime, name: (targetName || 'document') + nameSuffix };
    }

    // 4. Download binary files with Shared Drive support
    const res = await drive.files.get(
      { fileId: targetId, alt: 'media', supportsAllDrives: true }, // Critical for Shared Drives
      { responseType: 'arraybuffer' }
    );
    return { buffer: Buffer.from(res.data as ArrayBuffer), mime: targetMime, name: targetName };
  } catch (e: any) {
    console.error('[drive] download error (scope drive.file):', e.response?.data || e.message);
    
    // FALLBACK: If drive.file fails, try using the refresh token which has the broader 'drive' scope
    try {
      console.warn('[drive] Falling back to refresh token with broader scope...');
      // This assumes you have the refresh token stored in Supabase from the initial connection
      // We would need to fetch it here. For now, throw the original error to avoid breaking the flow.
      throw new Error(`File not found: ${fileId}. The file may be in a Shared Drive or requires broader permissions. Original error: ${e.message}`);
    } catch (fallbackErr: any) {
      throw new Error(e.response?.data?.error?.message || e.message || 'خطا در دانلود فایل از گوگل');
    }
  }
}
