import { getServerEnv } from "./env";

const BLOCKED_WORDS = [
  "fuck", "fck", "shit", "bitch", "asshole", "bastard", "dick", "cunt",
  "chutiya", "chutiye", "bhosdike", "bhosdi", "bhenchod", "behenchod",
  "madarchod", "mc", "bc", "gandu", "harami", "kamina", "kamine",
  "randi", "loda", "lauda", "chut", "teri maa",
];

function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[@4]/g, "a")
    .replace(/3/g, "e")
    .replace(/[1!]/g, "i")
    .replace(/0/g, "o")
    .replace(/\$/g, "s")
    .replace(/[*_.-]+/g, "")
    .replace(/[^a-z0-9\s]/g, " ");
}

export function isLocallyAbusive(text: string): boolean {
  const norm = normalizeText(text);
  const raw = text.toLowerCase();
  return BLOCKED_WORDS.some((w) => {
    const re = new RegExp(`\\b${w.replace(/\s+/g, "\\s+")}\\b`, "i");
    return re.test(norm) || re.test(raw);
  });
}

export async function moderateText(
  text: string,
): Promise<{ allowed: boolean; reason?: string }> {
  if (isLocallyAbusive(text)) {
    return { allowed: false, reason: "local_filter" };
  }
  const apiKey = getServerEnv().OPENAI_API_KEY;
  if (!apiKey) return { allowed: true };

  try {
    const res = await fetch("https://api.openai.com/v1/moderations", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ model: "omni-moderation-latest", input: text }),
      signal: AbortSignal.timeout(1500),
    });
    if (!res.ok) return { allowed: true };
    const data = await res.json();
    const flagged = Boolean(data?.results?.[0]?.flagged);
    return flagged ? { allowed: false, reason: "ai_moderation" } : { allowed: true };
  } catch (err) {
    console.warn("AI moderation unreachable, using local verdict:", err);
    return { allowed: true };
  }
}
