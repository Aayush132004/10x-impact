import { MAX_CHARS, buildSources, toReport } from "@/lib/build";
import { generateJson } from "@/lib/llm";
import { SYSTEM_PROMPT, buildUserPrompt } from "@/lib/prompt";
import { SAMPLE_NOTES, SAMPLE_SHEET } from "@/lib/sample";
import type { Report, ReportResponse } from "@/lib/types";
import { verifyReport } from "@/lib/verify";
import savedSample from "@/data/sample-report.json";

export const maxDuration = 60;

/**
 * The most text sent to the AI at once, in characters (English or Hinglish is about 3.5 per token).
 * A free Groq key allows 8,000 tokens a minute for the question and the answer together.
 * The sample data needs about 4,000 tokens for the question and 1,000 for the answer.
 */
const MAX_PROMPT_CHARS = 20_000;

const same =(a: string, b: string) => a.replace(/\s+/g, " ").trim() === b.replace(/\s+/g, " ").trim();

export async function POST(req: Request) {
  let body: { notes?: unknown; sheet?: unknown; org?: unknown; period?: unknown };
  try {
    body = await req.json();
  } catch {
    return fail("Something went wrong sending your data. Please try again.", 400);
  }
  const notes = typeof body.notes === "string" ? body.notes : "";
  const sheet = typeof body.sheet === "string" ? body.sheet : "";
  // What the user typed above the boxes wins over the model's guess for the letterhead.
  const org = typeof body.org === "string" ? body.org.trim().slice(0, 100) : "";
  const period = typeof body.period === "string" ? body.period.trim().slice(0, 60) : "";
  if (!notes.trim() && !sheet.trim()) return fail("Please paste some messages or a spreadsheet first.", 400);
  if (notes.length > MAX_CHARS || sheet.length > MAX_CHARS)
    return fail("That is a lot of text! Please paste one month or one quarter at a time.", 413);

  const src = buildSources(notes, sheet);
  if (!src.messages.length && !src.rows.length)
    return fail("We couldn't find any messages or spreadsheet rows in what you pasted.", 422);

  const system = SYSTEM_PROMPT;
  const userPrompt = buildUserPrompt(src.list);
  // Too big to ever fit the free limit: say so plainly, instead of "busy, try again".
  if (system.length + userPrompt.length > MAX_PROMPT_CHARS)
    return fail("That is more than the free AI service can read at once. Please paste one month at a time.", 413);

  const isSample = same(notes, SAMPLE_NOTES) && same(sheet, SAMPLE_SHEET);
  const counts = { messages: src.messages.length, rows: src.rows.length };
  const letterhead = (r: Report): Report => ({ ...r, title: org || r.title, period: period || r.period });

  try {
    const { data, provider } = await generateJson(system, userPrompt);
    const report = toReport(data, src.gaps);
    if (!report.did.length && !report.reached.length && !report.changed.length) throw new Error("Empty report");
    const v = verifyReport(letterhead(report), src.map);
    return Response.json({
      report: v.report,
      sources: src.map,
      mode: "live",
      provider,
      counts: { ...counts, numbersChecked: v.numbersChecked, numbersFlagged: v.numbersFlagged },
    } satisfies ReportResponse);
  } catch (e) {
    console.error("report generation failed:", e instanceof Error ? e.message : e);
    if (isSample) {
      // Honest fallback: a report made earlier from this same sample data, re-checked now.
      const v = verifyReport(letterhead(toReport(savedSample, src.gaps)), src.map);
      return Response.json({
        report: v.report,
        sources: src.map,
        mode: "saved",
        counts: { ...counts, numbersChecked: v.numbersChecked, numbersFlagged: v.numbersFlagged },
        notice: "The AI service is not available right now, so this is a saved example made earlier from the same sample data.",
      } satisfies ReportResponse);
    }
    const notSetUp = e instanceof Error && e.message === "No AI provider configured";
    return fail(
      notSetUp
        ? "The AI service is not set up on this site yet. You can still try the example data."
        : "The free AI service is busy right now. Please wait a minute and try again.",
      503,
    );
  }
}

const fail = (error: string, status: number) => Response.json({ error }, { status });
