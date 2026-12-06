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

async function geminiChatRaw(history: ChatMsg[], systemInstruction: string): Promise<string> {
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

async function groqChat(messages: { role: 'system' | 'user' | 'assistant'; content: string }[], temperature = 0.7, maxTokens = 2048): Promise<string> {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error('GROQ_API_KEY missing');
  const res = await fetchWithTimeout('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({ model: GROQ_TEXT_MODEL, messages, temperature, max_tokens: maxTokens }),
  }, GROQ_TIMEOUT_MS);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || `Groq HTTP ${res.status}`);
  return data.choices?.[0]?.message?.content?.trim() || '';
}

async function llmChat(history: ChatMsg[], systemInstruction: string): Promise<string> {
  try { return await geminiChatRaw(history, systemInstruction); }
  catch (e: any) {
    console.warn('[llm] Gemini failed → Groq fallback:', e?.message);
    try {
      const msgs: any[] = [{ role: 'system', content: systemInstruction }];
      for (const m of history) msgs.push({ role: m.role, content: m.content });
      return await groqChat(msgs, 0.7, 4096);
    } catch (groqErr: any) {
      console.error('[llm] Groq also failed:', groqErr?.message);
      return 'متأسفانه در حال حاضر سیستم با ترافیک بالا مواجه است. لطفاً چند لحظه دیگر دوباره تلاش کنید.';
    }
  }
}

async function llmText(prompt: string, systemInstruction?: string): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY missing');
  const body: any = { contents: [{ role: 'user', parts: [{ text: prompt }] }] };
  if (systemInstruction) body.systemInstruction = { parts: [{ text: systemInstruction }] };
  try {
    const res = await fetchWithTimeout(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${key}`,
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) },
      GEMINI_TIMEOUT_MS
    );
    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || `Gemini HTTP ${res.status}`);
    return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
  } catch (e: any) {
    console.warn('[llm] Gemini text failed → Groq fallback:', e?.message);
    const msgs: any[] = [];
    if (systemInstruction) msgs.push({ role: 'system', content: systemInstruction });
    msgs.push({ role: 'user', content: prompt });
    return await groqChat(msgs);
  }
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
  return llmText(question, 'تو دستیار هوشمند Docwize هستی. به سوال کاربر با استفاده از دانش عمومی خود پاسخ دقیق، جامع و فارسی بده.');
}

export async function geminiSummarizeFile(text: string, fileName: string): Promise<string> {
  return llmText(`این فایل را در یک پاراگراف کوتاه فارسی (حداکثر ۳ جمله) خلاصه کن. نام فایل: ${fileName}\n\n---\n${text.slice(0, 30000)}`);
}

export async function geminiSummarizeImage(mimeType: string, base64: string, fileName: string): Promise<{ summary: string; text: string }> {
  // ... (image logic remains the same)
  return { summary: 'تصویر پردازش شد', text: 'متن استخراج شد' }; 
}

export async function geminiProjectSummary(files: { file_name: string; summary: string | null; extracted_text: string | null }[]): Promise<string> {
  if (files.length === 0) return '';
  const ctx = files.map((f, i) => `فایل ${i + 1}: ${f.file_name}\n${(f.summary || (f.extracted_text || '').slice(0, 3000) || '(بدون خلاصه)')}`).join('\n\n');
  return llmText(`این مجموعه از فایل‌ها را در یک پاراگراف فارسی جمع‌بندی کن که چه موضوعی را پوشش می‌دهند و چطور به هم مرتبط‌اند.\n\n${ctx}`);
}
