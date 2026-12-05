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
  });
  return res.data.files || [];
}

export async function downloadDriveFile(refreshToken: string, fileId: string, mimeType: string) {
  const auth = await getDriveAuth(refreshToken);
  const drive = driveClient(auth);

  // Google Workspace files (Docs, Sheets, Slides) must be exported, not downloaded
  const isGoogleDoc = mimeType.startsWith('application/vnd.google-apps.') && mimeType !== 'application/vnd.google-apps.folder';

  if (isGoogleDoc) {
    let exportMime = 'application/pdf';
    let nameSuffix = '.pdf';
    
    if (mimeType === 'application/vnd.google-apps.spreadsheet') {
      exportMime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
      nameSuffix = '.xlsx';
    } else if (mimeType === 'application/vnd.google-apps.presentation') {
      exportMime = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
      nameSuffix = '.pptx';
    }

    const meta = await drive.files.get({ fileId, fields: 'name' });
    const res = await drive.files.export({ fileId, mimeType: exportMime }, { responseType: 'arraybuffer' });
    return { buffer: Buffer.from(res.data as ArrayBuffer), mime: exportMime, name: `${meta.data.name}${nameSuffix}` };
  }

  // Binary files (PDF, Docx, Images) download normally
  const meta = await drive.files.get({ fileId, fields: 'name' });
  const res = await drive.files.get({ fileId, alt: 'media' }, { responseType: 'arraybuffer' });
  return { buffer: Buffer.from(res.data as ArrayBuffer), mime: mimeType, name: meta.data.name };
}
