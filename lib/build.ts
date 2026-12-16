import { parseNotes } from "./notes";
import { analyseSheet, parseSheet, rowSources } from "./sheet";
import type { Claim, Question, Report, Source, Story } from "./types";

/** Characters allowed per box: a first guard against huge pastes. The API route also checks what it sends to the AI. */
export const MAX_CHARS = 40_000;

/** All numbered sources for one set of inputs. Same input → same ids. */
export function buildSources(notes: string, sheetText: string) {
  const messages = parseNotes(notes);
  const sheet = parseSheet(sheetText);
  const rows = rowSources(sheet);
  const { calcs, gaps } = analyseSheet(sheet);
  const list: Source[] = [...messages, ...rows, ...calcs, ...gaps];
  return { list, map: Object.fromEntries(list.map((s) => [s.id, s])), messages, rows, gaps };
}

// The model's JSON is untrusted: coerce it into the exact Report shape.
const str = (v: unknown, max = 600) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});
const refs = (v: unknown) => arr(v).map((r) => str(r, 10)).filter(Boolean);

// Source ids belong in "refs". Written into a sentence ("rose 37.9% (C3)") they read badly,
// and their digits would be checked as if they were numbers, so they are taken out.
const ID_TAGS = /\s*[([]\s*(?:see\s+)?[WSCG]\d+(?:\s*(?:,|;|and|&)\s*[WSCG]\d+)*\s*[)\]]/gi;
const prose = (v: unknown, max = 600) => str(v, max).replace(ID_TAGS, "").trim();

const claim = (v: unknown): Claim => {
  const o = obj(v);
  return { text: prose(o.text), refs: refs(o.refs) };
};
const claims = (v: unknown, max: number, keep: (c: Claim) => boolean = () => true) =>
  arr(v)
    .map(claim)
    .filter((c) => c.text && keep(c))
    .slice(0, max);

/** A model line that cites only code-found gaps (G…) just repeats one of them. */
const repeatsGap = (c: Claim) => c.refs.length > 0 && c.refs.every((r) => r.startsWith("G"));

export function toReport(raw: unknown, gaps: Source[]): Report {
  const o = obj(raw);
  const stories: Story[] = arr(o.stories)
    .map((s) => ({ quote: str(obj(s).quote, 300), who: str(obj(s).who, 80), ref: str(obj(s).ref, 10) }))
    .filter((s) => s.quote && s.ref)
    .slice(0, 2);
  const questions: Question[] = arr(o.questions)
    .map((q) => ({ question: prose(obj(q).question, 300), why: prose(obj(q).why, 300), refs: refs(obj(q).refs) }))
    .filter((q) => q.question)
    .slice(0, 3);
  return {
    title: str(o.title, 120) || "Programme update",
    period: str(o.period, 60),
    headline: claim(o.headline),
    did: claims(o.did, 4),
    reached: claims(o.reached, 4),
    changed: claims(o.changed, 3),
    stories,
    // Gaps found by code always come first, so they cannot be left out by the model.
    missing: [...gaps.map((g) => ({ text: g.text, refs: [g.id] })), ...claims(o.missing, 4, (c) => !repeatsGap(c))],
    questions,
  };
}
