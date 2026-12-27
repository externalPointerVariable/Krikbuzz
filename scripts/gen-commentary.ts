import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { generateInningsScript } from "../lib/cricket/scripts";
import { templateCommentary, validateCommentaryNumbers, type BallFact } from "../lib/commentary";
import { callLlm } from "../lib/llm";

const USE_LLM = process.argv.includes("--llm");

function parseLlmArray(raw: string | null): unknown[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw.match(/\[[\s\S]*\]/)?.[0] || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function batchEnrich(items: Array<{ key: string; fact: BallFact }>, out: Record<string, string>) {
  for (let i = 0; i < items.length; i += 20) {
    const chunk = items.slice(i, i + 20);
    const prompt = chunk
      .map((c, idx) => `${idx}: over ${c.fact.over_no}.${c.fact.ball_no} ${c.fact.bowler} to ${c.fact.striker}, bat ${c.fact.runs_bat}, ext ${c.fact.extra_runs}, wkt ${c.fact.wicket_type || "none"}, score ${c.fact.score.runs}/${c.fact.score.wickets}`)
      .join("\n");
    const raw = await callLlm(prompt, "Return ONLY JSON array of 1-line cricket commentary strings in order, using only provided numbers.", 8000);
    const arr = parseLlmArray(raw);
    chunk.forEach((c, idx) => {
      const candidate = arr[idx];
      out[c.key] = typeof candidate === "string" && validateCommentaryNumbers(candidate, c.fact) ? candidate : templateCommentary(c.fact);
    });
  }
}

async function main() {
  const out: Record<string, string> = {};
  const items: Array<{ key: string; fact: BallFact }> = [];
  for (const scriptId of [1, 2, 3]) {
    const inn1 = generateInningsScript(scriptId, 1, null);
    const inn2 = generateInningsScript(scriptId, 2, inn1[inn1.length - 1].score.runs + 1);
    for (const ball of [...inn1, ...inn2]) {
      const fact: BallFact = {
        over_no: ball.overNo, ball_no: ball.ballNo, striker: ball.striker, bowler: ball.bowler,
        runs_bat: ball.runsBat, extra_runs: ball.extraRuns, extra_type: ball.extraType, wicket_type: ball.wicketType, score: ball.score,
      };
      const key = `${scriptId}:${ball.innings}:${ball.deliveryIndex}`;
      if (USE_LLM) items.push({ key, fact });
      else out[key] = templateCommentary(fact);
    }
  }
  if (USE_LLM) await batchEnrich(items, out);
  const dir = resolve(process.cwd(), "data");
  await mkdir(dir, { recursive: true });
  await writeFile(resolve(dir, "commentary.json"), JSON.stringify(out), "utf8");
  console.log(`Generated ${Object.keys(out).length} commentary lines (llm=${USE_LLM}).`);
}

main().catch((err) => { console.error(err); process.exitCode = 1; });
