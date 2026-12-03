export type ExtractResult = {
  text: string;
  needsVision: boolean;
  mimeType: string;
  base64?: string;
};

export async function extractText(buffer: Buffer, mimeType: string, fileName: string): Promise<ExtractResult> {
  const ext = (fileName.split('.').pop() || '').toLowerCase();
  const mt = (mimeType || '').toLowerCase();

  // PDF
  if (mt === 'application/pdf' || ext === 'pdf') {
    try {
      const mod: any = await import('pdf-parse' as any).catch(() => null);
      if (mod) {
        const pdfParse = mod.default || mod;
        const data = await pdfParse(buffer);
        if (data?.text && data.text.trim().length > 30) {
          return { text: data.text, needsVision: false, mimeType: 'application/pdf' };
        }
      }
    } catch { /* fall through */ }
    return { text: '', needsVision: true, mimeType: 'application/pdf', base64: buffer.toString('base64') };
  }

  // Images
  if (mt.startsWith('image/')) {
    return { text: '', needsVision: true, mimeType: mt, base64: buffer.toString('base64') };
  }

  // DOCX
  if (ext === 'docx' || mt.includes('word')) {
    try {
      const mod: any = await import('mammoth' as any).catch(() => null);
      if (mod) {
        const mammoth = mod.default || mod;
        const result = await mammoth.extractRawText({ buffer });
        if (result?.value) return { text: result.value, needsVision: false, mimeType: mt };
      }
    } catch { /* fall */ }
    return { text: '', needsVision: false, mimeType: mt };
  }

  // XLSX / XLS
  if (ext === 'xlsx' || ext === 'xls' || mt.includes('sheet')) {
    try {
      const mod: any = await import('xlsx' as any).catch(() => null);
      if (mod) {
        const xlsx = mod.default || mod;
        const wb = xlsx.read(buffer, { type: 'buffer' });
        let out = '';
        for (const name of wb.SheetNames) {
          out += `\n--- Sheet: ${name} ---\n`;
          out += xlsx.utils.sheet_to_csv(wb.Sheets[name]);
        }
        if (out.trim().length > 0) return { text: out, needsVision: false, mimeType: mt };
      }
    } catch { /* fall */ }
    return { text: '', needsVision: false, mimeType: mt };
  }

  // Plain text
  if (ext === 'txt' || ext === 'md' || ext === 'csv' || mt === 'text/plain' || mt === 'text/csv') {
    return { text: buffer.toString('utf-8'), needsVision: false, mimeType: mt };
  }

  // PPTX — extract slide text via unzip
  if (ext === 'pptx' || mt.includes('presentation')) {
    try {
      const JSZip: any = (await import('jszip' as any).catch(() => null));
      if (JSZip) {
        const zip = await (JSZip.default || JSZip).loadAsync(buffer);
        let out = '';
        const slideFiles = Object.keys(zip.files).filter(n => /ppt\/slides\/slide\d+\.xml$/.test(n));
        for (const name of slideFiles.sort()) {
          const xml = await zip.files[name].async('string');
          const texts = xml.match(/<a:t>([^<]*)<\/a:t>/g) || [];
          const plain = texts.map((t: string) => t.replace(/<\/?a:t>/g, '')).join(' ');
          if (plain) out += plain + '\n';
        }
        if (out.trim().length > 0) return { text: out, needsVision: false, mimeType: mt };
      }
    } catch { /* fall */ }
    return { text: '', needsVision: false, mimeType: mt };
  }

  return { text: '', needsVision: false, mimeType: mt };
}
