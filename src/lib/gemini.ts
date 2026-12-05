const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
const GROQ_TEXT_MODEL   = process.env.GROQ_MODEL        || 'openai/gpt-oss-120b';
const GROQ_VISION_MODEL = process.env.GROQ_VISION_MODEL || 'llama-3.2-11b-vision-preview'; // Correct Groq vision model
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

async function geminiText(prompt: string, systemInstruction?: string): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY missing');
  const body: any = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0.7, maxOutputTokens: 2048 },
  };
  if (systemInstruction) body.systemInstruction = { parts: [{ text: systemInstruction }] };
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

async function geminiChatRaw(history: ChatMsg[], systemInstruction: string): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY missing');
  const contents = history.map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));
  const body = {
    systemInstruction: { parts: [{ text: systemInstruction }] },
    contents,
    generationConfig: { temperature: 0.7, maxOutputTokens: 4096 },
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

async function geminiVision(prompt: string, mimeType: string, base64: string): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY missing');
  
  // Normalize JFIF to JPEG for Gemini
  const safeMime = mimeType === 'image/jfif' ? 'image/jpeg' : mimeType;

  const body = {
    contents: [{ role: 'user', parts: [
      { text: prompt },
      { inline_data: { mime_type: safeMime, data: base64 } },
    ]}],
    generationConfig: { temperature: 0.5, maxOutputTokens: 2048 },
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
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error('Groq empty');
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
      temperature: 0.5,
      max_tokens: 2048,
    }),
  }, GROQ_TIMEOUT_MS);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || `Groq vision HTTP ${res.status}`);
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error('Groq vision empty');
  return text;
}

async function llmText(prompt: string, systemInstruction?: string): Promise<string> {
  try { return await geminiText(prompt, systemInstruction); }
  catch (e: any) {
    console.warn('[llm] Gemini → Groq text fallback:', e?.message);
    const msgs: any[] = [];
    if (systemInstruction) msgs.push({ role: 'system', content: systemInstruction });
    msgs.push({ role: 'user', content: prompt });
    return await groqChat(msgs);
  }
}

async function llmChat(history: ChatMsg[], systemInstruction: string): Promise<string> {
  try { return await geminiChatRaw(history, systemInstruction); }
  catch (e: any) {
    console.warn('[llm] Gemini → Groq chat fallback:', e?.message);
    const msgs: any[] = [{ role: 'system', content: systemInstruction }];
    for (const m of history) msgs.push({ role: m.role, content: m.content });
    return await groqChat(msgs, 0.7, 4096);
  }
}

async function llmVision(prompt: string, mimeType: string, base64: string): Promise<string> {
  try { return await geminiVision(prompt, mimeType, base64); }
  catch (e: any) {
    console.warn('[llm] Gemini → Groq vision fallback:', e?.message);
    return await groqVision(prompt, mimeType, base64);
  }
}

export async function geminiGenerate(parts: Part[], systemInstruction?: string): Promise<string> {
  const prompt = parts.filter((p): p is { text: string } => 'text' in p).map(p => p.text).join('\n');
  return llmText(prompt, systemInstruction);
}

export async function geminiChat(history: ChatMsg[], fileContext: string): Promise<string> {
  const sys = fileContext
    ? `تو دستیار هوشمند Docwize هستی و به کاربر در تحلیل اسناد کمک می‌کنی. محتوای فایل‌های پروژه در ادامه آمده است. همیشه فارسی پاسخ بده و به محتوای فایل‌ها ارجاع بده. اگر سوال مربوط به فایل‌ها نیست، محترمانه بگو.\n\n=== محتوای فایل‌ها ===\n${fileContext}\n=== پایان ===`
    : 'تو دستیار هوشمند Docwize هستی. فارسی پاسخ بده.';
  return llmChat(history, sys);
}

export async function geminiSummarizeFile(text: string, fileName: string): Promise<string> {
  return llmText(
    `این فایل را در یک پاراگراف کوتاه فارسی (حداکثر ۳ جمله) خلاصه کن. نام فایل: ${fileName}\n\n---\n${text.slice(0, 30000)}`
  );
}

export async function geminiSummarizeImage(mimeType: string, base64: string, fileName: string): Promise<{ summary: string; description: string }> {
  const prompt = `این تصویر را در یک پاراگراف کوتاه فارسی (حداکثر ۳ جمله) خلاصه کن. نام فایل: ${fileName}`;
  try {
    const summary = await llmVision(prompt, mimeType, base64);
    return { summary, description: summary };
  } catch (e: any) {
    console.error('[llm] Vision failed on both Gemini and Groq:', e?.message);
    throw e; // Rethrow so the UI can show a proper error instead of a silent fallback
  }
}

export async function geminiProjectSummary(files: { file_name: string; summary: string | null; extracted_text: string | null }[]): Promise<string> {
  if (files.length === 0) return '';
  const ctx = files.map((f, i) => `فایل ${i + 1}: ${f.file_name}\n${(f.summary || (f.extracted_text || '').slice(0, 3000) || '(بدون خلاصه)')}`).join('\n\n');
  return llmText(
    `این مجموعه از فایل‌ها را در یک پاراگراف فارسی جمع‌بندی کن که چه موضوعی را پوشش می‌دهند و چطور به هم مرتبط‌اند.\n\n${ctx}`
  );
}
