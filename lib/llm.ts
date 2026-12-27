import { getServerEnv } from "./env";

const DEFAULT_GROQ_MODEL = "openai/gpt-oss-20b";
const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";

async function callGroq(
  prompt: string,
  system: string,
  timeoutMs: number,
): Promise<string | null> {
  const e = getServerEnv();
  const key = e.GROQ_API_KEY;
  if (!key) return null;
  const model = e.LLM_MODEL || DEFAULT_GROQ_MODEL;
  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        messages: [{ role: "system", content: system }, { role: "user", content: prompt }],
        temperature: 0.3,
        max_tokens: 180,
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (res.status === 429 || !res.ok) return null;
    const data = await res.json();
    return data?.choices?.[0]?.message?.content?.trim() || null;
  } catch {
    return null;
  }
}

async function callGemini(
  prompt: string,
  system: string,
  timeoutMs: number,
): Promise<string | null> {
  const key = getServerEnv().GEMINI_API_KEY;
  if (!key) return null;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${DEFAULT_GEMINI_MODEL}:generateContent?key=${key}`;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ parts: [{ text: prompt }] }],
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (res.status === 429 || !res.ok) return null;
    const data = await res.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
  } catch {
    return null;
  }
}

export async function callLlm(
  prompt: string,
  system: string,
  timeoutMs = 1500,
): Promise<string | null> {
  const groq = await callGroq(prompt, system, timeoutMs);
  if (groq) return groq;
  return callGemini(prompt, system, timeoutMs);
}
