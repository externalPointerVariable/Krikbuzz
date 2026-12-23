import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { generateInningsScript } from "../lib/cricket/scripts";
import { templateCommentary, type BallFact } from "../lib/commentary";

async function main() {
  const out: Record<string, string> = {};
  for (const scriptId of [1, 2, 3]) {
    const inn1 = generateInningsScript(scriptId, 1, null);
    const target = inn1[inn1.length - 1].score.runs + 1;
    const inn2 = generateInningsScript(scriptId, 2, target);

    for (const ball of [...inn1, ...inn2]) {
      const fact: BallFact = {
        over_no: ball.overNo,
        ball_no: ball.ballNo,
        striker: ball.striker,
        bowler: ball.bowler,
        runs_bat: ball.runsBat,
        extra_runs: ball.extraRuns,
        extra_type: ball.extraType,
        wicket_type: ball.wicketType,
        score: ball.score,
      };
      out[`${scriptId}:${ball.innings}:${ball.deliveryIndex}`] = templateCommentary(fact);
    }
  }
  const dir = resolve(process.cwd(), "data");
  await mkdir(dir, { recursive: true });
  await writeFile(resolve(dir, "commentary.json"), JSON.stringify(out), "utf8");
  console.log(`Generated ${Object.keys(out).length} commentary lines.`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
