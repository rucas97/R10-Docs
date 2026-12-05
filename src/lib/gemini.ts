const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
const GROQ_TEXT_MODEL   = process.env.GROQ_MODEL        || 'openai/gpt-oss-120b';
const GROQ_VISION_MODEL = process.env.GROQ_VISION_MODEL || 'llama-3.2-11b-vision-preview';
const GEMINI_TIMEOUT_MS = 15000;
const GROQ_TIMEOUT_MS   = 30000;

type Part = { text: string } | { inline_data: { mime_type: string; data: string } };
type ChatMsg = { role: 'user' | 'assistant'; content: string };

async function fetchWithTimeout(url: string, options: RequestInit, timeoutMs: number) {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), timeoutMs);
  try { return await fetch(url, { ...options, signal: ctrl.signal }); }
  finally { clearTimeout(id); }
}

function extractJson(raw: string): any | null {
  if (!raw) return null;
  let s = raw.trim();
  const fence = s.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) s = fence[1].trim();
  const first = s.indexOf('{');
  const last = s.lastIndexOf('}');
  if (first < 0 || last <= first) return null;
  s = s.slice(first, last + 1);
  try { return JSON.parse(s); } catch { return null; }
}

async function geminiVision(prompt: string, mimeType: string, base64: string): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY missing');
  const safeMime = mimeType === 'image/jfif' ? 'image/jpeg' : mimeType;
  const body = {
    contents: [{ role: 'user', parts: [
      { text: prompt },
      { inline_data: { mime_type: safeMime, data: base64 } },
    ]}],
    generationConfig: { temperature: 0.2, maxOutputTokens: 2048 },
  };
  const res = await fetchWithTimeout(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${key}`,
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) },
    GEMINI_TIMEOUT_MS
  );
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || `Gemini HTTP ${res.status}`);
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!text) throw new Error('Gemini empty');
  return text;
}

async function groqVision(prompt: string, mimeType: string, base64: string): Promise<string> {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error('GROQ_API_KEY missing');
  const safeMime = mimeType === 'image/jfif' ? 'image/jpeg' : mimeType;
  const res = await fetchWithTimeout('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: GROQ_VISION_MODEL,
      messages: [{
        role: 'user',
        content: [
          { type: 'text', text: prompt },
          { type: 'image_url', image_url: { url: `data:${safeMime};base64,${base64}` } },
        ],
      }],
      temperature: 0.2,
      max_tokens: 2048,
    }),
  }, GROQ_TIMEOUT_MS);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || `Groq vision HTTP ${res.status}`);
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error('Groq vision empty');
  return text;
}

async function llmVision(prompt: string, mimeType: string, base64: string): Promise<string> {
  try { return await geminiVision(prompt, mimeType, base64); }
  catch (e: any) {
    console.warn('[llm] Gemini → Groq vision fallback:', e?.message);
    return await groqVision(prompt, mimeType, base64);
  }
}

async function llmText(prompt: string, systemInstruction?: string): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY missing');
  const body: any = { contents: [{ role: 'user', parts: [{ text: prompt }] }] };
  if (systemInstruction) body.systemInstruction = { parts: [{ text: systemInstruction }] };
  const res = await fetchWithTimeout(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${key}`,
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) },
    GEMINI_TIMEOUT_MS
  );
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || `Gemini HTTP ${res.status}`);
  return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
}

async function llmChat(history: ChatMsg[], systemInstruction: string): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY missing');
  const contents = history.map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));
  const body = { systemInstruction: { parts: [{ text: systemInstruction }] }, contents };
  const res = await fetchWithTimeout(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${key}`,
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) },
    GEMINI_TIMEOUT_MS
  );
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || `Gemini HTTP ${res.status}`);
  return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
}

export async function geminiChat(history: ChatMsg[], fileContext: string): Promise<string> {
  const sys = fileContext
    ? `تو دستیار هوشمند Docwize هستی. پاسخ سوال را صرفاً از بین محتوای فایل‌های پروژه پیدا کن.
اگر پاسخ در فایل‌ها نبود، دقیقاً و فقط این جمله را بنویس: «این سوال در اسناد پروژه یافت نشد.» و هیچ توضیح دیگری نده.
محتوای فایل‌ها:
${fileContext}`
    : 'تو دستیار هوشمند Docwize هستی. فارسی پاسخ بده.';
  return llmChat(history, sys);
}

export async function geminiGeneralAnswer(question: string): Promise<string> {
  return llmText(question, 'تو دستیار هوشمند Gemini هستی. به سوال کاربر با استفاده از دانش عمومی خود پاسخ دقیق، جامع و فارسی بده.');
}

export async function geminiSummarizeFile(text: string, fileName: string): Promise<string> {
  return llmText(`این فایل را در یک پاراگراف کوتاه فارسی (حداکثر ۳ جمله) خلاصه کن. نام فایل: ${fileName}\n\n---\n${text.slice(0, 30000)}`);
}

export async function geminiSummarizeImage(mimeType: string, base64: string, fileName: string): Promise<{ summary: string; text: string }> {
  const prompt = `You are an OCR and document analysis tool.
1. Extract ALL text from this image exactly as it appears in the original language. Do not summarize the text, transcribe it.
2. Provide a short summary in Persian (max 3 sentences).
Return the response as a JSON object with keys "text" and "summary". Example: {"text": "...", "summary": "..."}`;
  
  try {
    const raw = await llmVision(prompt, mimeType, base64);
    const parsed = extractJson(raw);
    if (parsed && parsed.text && parsed.summary) {
      return { summary: parsed.summary, text: parsed.text };
    }
    return { summary: raw, text: raw };
  } catch (e: any) {
    console.error('[llm] Vision failed on both:', e?.message);
    throw e;
  }
}

export async function geminiProjectSummary(files: { file_name: string; summary: string | null; extracted_text: string | null }[]): Promise<string> {
  if (files.length === 0) return '';
  const ctx = files.map((f, i) => `فایل ${i + 1}: ${f.file_name}\n${(f.summary || (f.extracted_text || '').slice(0, 3000) || '(بدون خلاصه)')}`).join('\n\n');
  return llmText(`این مجموعه از فایل‌ها را در یک پاراگراف فارسی جمع‌بندی کن که چه موضوعی را پوشش می‌دهند و چطور به هم مرتبط‌اند.\n\n${ctx}`);
}
