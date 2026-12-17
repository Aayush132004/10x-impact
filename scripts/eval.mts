// Measures how often the report is right, on the example data, with the live AI.
//   npx tsx --env-file=.env.local scripts/eval.mts [runs] [--save]
// Each run: the AI reads the messages, code checks its facts and builds the report.
// Prints, per run, what the AI gave, what was left out and why, and any line marked "Check".
// Writes every report line next to the message or figure it came from, for a person to read and judge.
// --save keeps the first run's AI answer as data/sample-report.json (the offline example).
import { writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildSources, readFacts, toReport } from "../lib/build";
import { generateJson } from "../lib/llm";
import { SYSTEM_PROMPT, buildUserPrompt } from "../lib/prompt";
import { SAMPLE_NOTES, SAMPLE_SHEET } from "../lib/sample";
import { verifyReport } from "../lib/verify";

const runs = Number(process.argv.find((a) => /^\d+$/.test(a)) ?? 3);
const save = process.argv.includes("--save");
const src = buildSources(SAMPLE_NOTES, SAMPLE_SHEET);
const prompt = buildUserPrompt(src.list);
const out: string[] = [];
const total = { facts: 0, used: 0, dropped: 0, lines: 0, flagged: 0, aiSummary: 0 };
const reasons: Record<string, number> = {};

for (let i = 1; i <= runs; i++) {
  if (i > 1) await new Promise((r) => setTimeout(r, 20_000)); // stay inside the free per-minute limit
  const { data } = await generateJson(SYSTEM_PROMPT, prompt);
  if (save && i === 1) writeFileSync("data/sample-report.json", JSON.stringify(data, null, 2) + "\n");
  const facts = readFacts(data);
  const { report, used, dropped } = toReport(data, src, { org: "Animal Helper" });
  const v = verifyReport(report, src.map).report;
  const lines = [v.headline, ...v.did, ...v.reached, ...v.changed, ...v.challenges, ...v.next];
  const flagged = lines.filter((c) => c.status === "unchecked");
  const aiSummary = report.headline.refs.join() !== "" && !/went (up|down)|stayed about the same/.test(report.headline.text);
  for (const d of dropped) reasons[d.reason] = (reasons[d.reason] ?? 0) + 1;
  Object.assign(total, {
    facts: total.facts + facts.length,
    used: total.used + used,
    dropped: total.dropped + dropped.length,
    lines: total.lines + lines.length + v.stories.length,
    flagged: total.flagged + flagged.length,
    aiSummary: total.aiSummary + (aiSummary ? 1 : 0),
  });
  console.log(`run ${i}: ${facts.length} facts, ${used} used, ${dropped.length} left out, ${lines.length + v.stories.length} lines, ${flagged.length} marked Check`);

  out.push(`\n## Run ${i}\n`);
  const show = (title: string, text: string, refs: string[]) => {
    out.push(`- [${title}] ${text}`);
    for (const r of refs) out.push(`    - ${r}: ${src.map[r]?.show ?? src.map[r]?.text ?? "?"}`);
  };
  show("summary", v.headline.text, v.headline.refs);
  for (const [title, xs] of [["highlight", v.did], ["reached", v.reached], ["progress", v.changed], ["challenge", v.challenges], ["next", v.next]] as const)
    for (const c of xs) show(title, c.text + (c.status === "unchecked" ? "  **CHECK**" : ""), c.refs);
  for (const s of v.stories) show("story", `"${s.quote}" (${s.who})${s.exact ? "" : "  **NOT EXACT**"}`, [s.ref]);
  out.push("\nLeft out:");
  for (const d of dropped) out.push(`- (${d.reason}) ${d.fact.from} ${d.fact.type}: ${d.fact.text} | evidence: ${d.fact.evidence}`);
}

console.log("\ntotal:", total, "\nleft out, by reason:", reasons);
const file = join(tmpdir(), "field-notes-eval.md");
writeFileSync(file, `# Eval: ${runs} runs\n\n${JSON.stringify(total)}\n${JSON.stringify(reasons)}\n` + out.join("\n"));
console.log("every line, with its source:", file);
