import { google } from 'googleapis';

export function makeOAuthClient() {
  const clientId = process.env.GOOGLE_DRIVE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_DRIVE_CLIENT_SECRET;
  const redirect = `${process.env.NEXT_PUBLIC_SITE_URL || 'https://www.docwize.site'}/api/projects/google-drive/callback`;
  if (!clientId || !clientSecret) throw new Error('Google Drive OAuth env missing');
  return new google.auth.OAuth2(clientId, clientSecret, redirect);
}

export function driveClient(auth: any) {
  return google.drive({ version: 'v3', auth });
}

export const DRIVE_SCOPE = ['https://www.googleapis.com/auth/drive.readonly'];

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

  const isGoogleDoc =
    mimeType.startsWith('application/vnd.google-apps.') && mimeType !== 'application/vnd.google-apps.folder';

  if (isGoogleDoc) {
    const exportMime =
      mimeType === 'application/vnd.google-apps.spreadsheet'
        ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        : mimeType === 'application/vnd.google-apps.presentation'
        ? 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
        : 'application/pdf';
    const res = await drive.files.export({ fileId, mimeType: exportMime }, { responseType: 'arraybuffer' });
    return { buffer: Buffer.from(res.data as ArrayBuffer), mime: exportMime, name: undefined };
  }

  const meta = await drive.files.get({ fileId, fields: 'name' });
  const res = await drive.files.get({ fileId, alt: 'media' }, { responseType: 'arraybuffer' });
  return { buffer: Buffer.from(res.data as ArrayBuffer), mime: mimeType, name: meta.data.name };
}
