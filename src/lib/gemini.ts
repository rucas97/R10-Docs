const MODEL = process.env.GEMINI_MODEL || 'gemini-2.0-flash';

function endpoint() {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY missing');
  return `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${key}`;
}

type Part = { text: string } | { inline_data: { mime_type: string; data: string } };

export async function geminiGenerate(parts: Part[], systemInstruction?: string): Promise<string> {
  const body: any = {
    contents: [{ role: 'user', parts }],
    generationConfig: { temperature: 0.7, maxOutputTokens: 2048 },
  };
  if (systemInstruction) body.systemInstruction = { parts: [{ text: systemInstruction }] };

  const res = await fetch(endpoint(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || 'Gemini error');
  return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
}

export async function geminiChat(history: { role: 'user'|'assistant'; content: string }[], fileContext: string): Promise<string> {
  const sys = fileContext
    ? `تو دستیار هوشمند Docwize هستی و به کاربر در تحلیل اسناد کمک می‌کنی. محتوای فایل‌های پروژه در ادامه آمده است. همیشه فارسی پاسخ بده و به محتوای فایل‌ها ارجاع بده. اگر سوال مربوط به فایل‌ها نیست، محترمانه بگو.\n\n=== محتوای فایل‌ها ===\n${fileContext}\n=== پایان ===`
    : 'تو دستیار هوشمند Docwize هستی. فارسی پاسخ بده.';

  const contents = history.map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  const res = await fetch(endpoint(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: sys }] },
      contents,
      generationConfig: { temperature: 0.7, maxOutputTokens: 4096 },
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || 'Gemini error');
  return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
}

export async function geminiSummarizeFile(text: string, fileName: string): Promise<string> {
  const parts: Part[] = [{
    text: `این فایل را در یک پاراگراف کوتاه فارسی (حداکثر ۳ جمله) خلاصه کن. نام فایل: ${fileName}\n\n---\n${text.slice(0, 30000)}`,
  }];
  return geminiGenerate(parts);
}

export async function geminiSummarizeImage(mimeType: string, base64: string, fileName: string): Promise<{ summary: string; description: string }> {
  const parts: Part[] = [
    { text: `این تصویر را در یک پاراگراف کوتاه فارسی خلاصه کن. نام فایل: ${fileName}` },
    { inline_data: { mime_type: mimeType, data: base64 } },
  ];
  const summary = await geminiGenerate(parts);
  return { summary, description: summary };
}

export async function geminiProjectSummary(files: { file_name: string; summary: string | null; extracted_text: string | null }[]): Promise<string> {
  if (files.length === 0) return '';
  const ctx = files.map((f, i) => `فایل ${i + 1}: ${f.file_name}\n${(f.summary || (f.extracted_text || '').slice(0, 3000) || '(بدون خلاصه)')}`).join('\n\n');
  return geminiGenerate([{
    text: `این مجموعه از فایل‌ها را در یک پاراگراف فارسی جمع‌بندی کن که چه موضوعی را پوشش می‌دهند و چطور به هم مرتبط‌اند.\n\n${ctx}`,
  }]);
}
