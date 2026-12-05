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

export const DRIVE_SCOPE = ['https://www.googleapis.com/auth/drive.file'];

export async function getDriveAuth(refreshToken: string) {
  const oauth = makeOAuthClient();
  oauth.setCredentials({ refresh_token: refreshToken });
  return oauth;
}

export async function listDriveFiles(refreshToken: string) {
  const auth = await getDriveAuth(refreshToken);
  const drive = driveClient(auth);
  const res = await drive.files.list({
    q: "trashed = false",
    fields: 'files(id, name, mimeType, size, modifiedTime, webViewLink, iconLink)',
    pageSize: 50,
    orderBy: 'modifiedTime desc',
    supportsAllDrives: true,
    includeItemsFromAllDrives: true,
  });
  return res.data.files || [];
}

export async function downloadDriveFile(refreshToken: string, fileId: string, mimeType: string) {
  const auth = await getDriveAuth(refreshToken);
  const drive = driveClient(auth);

  let targetId = fileId;
  let targetMime = mimeType;
  let targetName = undefined;

  try {
    // 1. Fetch metadata to resolve shortcuts and get the real name
    const meta = await drive.files.get({
      fileId: targetId,
      fields: 'name, mimeType, shortcutDetails',
      supportsAllDrives: true,
    });

    targetName = meta.data.name || undefined;

    // 2. Handle Shortcuts
    if (meta.data.mimeType === 'application/vnd.google-apps.shortcut' && meta.data.shortcutDetails) {
      targetId = meta.data.shortcutDetails.targetId!;
      targetMime = meta.data.shortcutDetails.targetMimeType!;
    } else {
      targetMime = meta.data.mimeType || mimeType;
    }

    // 3. Handle Google Workspace files (Docs, Sheets, Slides) - must export them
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

    // 4. Download binary files (Images, PDFs, MS Office, etc.) directly
    const res = await drive.files.get(
      { fileId: targetId, alt: 'media', supportsAllDrives: true },
      { responseType: 'arraybuffer' }
    );
    return { buffer: Buffer.from(res.data as ArrayBuffer), mime: targetMime, name: targetName };
  } catch (e: any) {
    console.error('[drive] download error', e.response?.data || e.message);
    throw new Error(e.response?.data?.error?.message || e.message || 'خطا در دانلود فایل از گوگل');
  }
}
