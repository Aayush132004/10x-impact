import { parseNotes } from "./notes";
import { analyseSheet, describeSheet, parseSheet, rowSources } from "./sheet";
import type { Claim, DropReason, Fact, FactType, Report, Source, Story } from "./types";
import { checkClaim, norm, numbersIn, wordNumbersIn } from "./verify";

/** Characters allowed per box: a first guard against huge pastes. The API route also checks what it sends to the AI. */
export const MAX_CHARS = 40_000;

/** All numbered sources for one set of inputs. Same input → same ids. */
export function buildSources(notes: string, sheetText: string) {
  const messages = parseNotes(notes);
  const sheet = parseSheet(sheetText);
  const rows = rowSources(sheet);
  const { calcs, gaps } = analyseSheet(sheet);
  const list: Source[] = [...messages, ...rows, ...calcs, ...gaps];
  const year = notes.match(/\b\d{1,2}[/.-]\d{1,2}[/.-](\d{4}|\d{2})\b/)?.[1];
  return {
    list,
    map: Object.fromEntries(list.map((s) => [s.id, s])),
    messages,
    rows,
    calcs,
    gaps,
    periods: sheet.rows.length ? describeSheet(sheet).periods : [],
    year: year ? (year.length === 2 ? `20${year}` : year) : "",
  };
}

export type Built = ReturnType<typeof buildSources>;

// The model's JSON is untrusted: coerce it into the exact Report shape.
const str = (v: unknown, max = 600) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});
const refs = (v: unknown) => arr(v).map((r) => str(r, 10)).filter(Boolean);

// Source ids belong in "refs". Written into a sentence ("rose 37.9% (C3)") they read badly,
// and their digits would be checked as if they were numbers, so they are taken out.
const ID_TAGS = /\s*[([]\s*(?:see\s+)?[WSCG]\d+(?:\s*(?:,|;|and|&)\s*[WSCG]\d+)*\s*[)\]]/gi;
// The model may copy Devanagari digits (१२) from a Hindi message. The checker reads 0-9, so they are
// turned into 0-9 first: otherwise a number written as १२ would never be checked at all.
const digits = (s: string) => s.replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966));
// Ids written as words in a sentence ("Message W18 says", "C7 shows") are reworded or dropped.
const ID = "[WSCG]\\d+";
const IDS = `${ID}(?:\\s*(?:,|and|&)\\s*${ID})*`;
const bareIds = (s: string) =>
  s
    .replace(new RegExp(`\\b(message|row|source)s?\\s+(${IDS})\\b`, "gi"), (_, noun: string, ids: string) => {
      const many = /,|and|&/.test(ids);
      const word = noun.toLowerCase() === "message" ? "message" : noun.toLowerCase() === "row" ? "sheet row" : "source";
      const out = many ? `${word}s` : `a ${word}`;
      return /^[A-Z]/.test(noun) ? out.charAt(0).toUpperCase() + out.slice(1) : out;
    })
    .replace(new RegExp(`\\b${IDS}\\s+(shows|indicates|notes|says|records)\\b`, "g"), (_, verb: string) => `the figures ${verb.replace(/s$/, "")}`)
    .replace(new RegExp(`\\s*\\b${IDS}\\b`, "g"), "")
    .replace(/(^|[.!?]\s+)the figures/g, (_, p: string) => `${p}The figures`)
    .replace(/\s+([,.;])/g, "$1");
// Report words, not survey words. The model is told this too; these are the ones it still slips in.
const plainWords = (s: string) =>
  s
    .replace(/\bbaseline\b/gi, (w) => (w[0] === "B" ? "Start-of-term" : "start-of-term"))
    .replace(/\bend[\s\u2010-\u2011-]?line\b/gi, (w) => (w[0] === "E" ? "End-of-term" : "end-of-term"))
    .replace(/\b(d)ata (is|was)\b/gi, (_, d: string, v: string) => `${d === "D" ? "F" : "f"}igures ${/is/i.test(v) ? "are" : "were"}`)
    .replace(/\b(d)ata\b/gi, (_, d: string) => (d === "D" ? "Figures" : "figures"));

/**
 * A story is the moment itself, not the whole message. When the model copies a message that holds
 * someone's own words in quote marks, keep just those words (and the translation right after them).
 * Otherwise a very long quote is cut to its first sentence. Either way it stays the team's exact words.
 */
// Quote marks around the whole quote are the page's job, so a pair the model added is taken off.
const unwrap = (q: string) => (/^["“][^"“”]*["”]$/.test(q) ? q.slice(1, -1).trim() : q);

export function shortQuote(q: string) {
  // The closing mark may be missing when the model cut the message short.
  const inner = q.match(/["“]([^"“”]+)(?:["”]|$)(\s*\([^)]+\))?/);
  if (inner && inner[1].trim().split(/\s+/).length >= 5) return (inner[1].trim() + (inner[2] ?? "")).trim();
  if (q.split(/\s+/).length > 25) {
    const first = q.match(/^.*?[.!?](?=\s|$)/)?.[0];
    if (first && first.split(/\s+/).length >= 4) return first;
  }
  return q;
}
export const prose = (v: unknown, max = 600) => plainWords(digits(bareIds(str(v, max).replace(ID_TAGS, "")))).trim();

// ---------------------------------------------------------------------------------------------
// The AI hands back facts. Each one is checked against the message it names; the report is then
// put together by code. Lines come from checked facts or from code; the AI never writes a figure line.

// Two facts that say the same thing ("we need a new volunteer" twice) keep only the first.
const words = (s: string) => new Set(s.toLowerCase().match(/[a-z]{4,}/g) ?? []);
const repeats = (a: string, b: string) => {
  const x = words(a);
  const y = words(b);
  const shared = [...x].filter((w) => y.has(w)).length;
  return shared / Math.max(1, Math.min(x.size, y.size)) >= 0.6;
};

const TYPES: FactType[] = ["activity", "reach", "progress", "challenge", "plan", "story"];

/** The model's JSON is untrusted: keep only well-formed facts. */
export function readFacts(raw: unknown): Fact[] {
  return arr(obj(raw).facts)
    .map((v) => {
      const o = obj(v);
      const type = str(o.type, 20).toLowerCase() as FactType;
      return { from: str(o.from, 10).toUpperCase(), type, text: prose(o.text, 300), evidence: str(o.evidence, 400) };
    })
    .filter((f) => TYPES.includes(f.type))
    .slice(0, 30);
}

/** Senders' own names, so a fact that names a person can be left out. "Dr" and similar are skipped. */
export function senderNames(messages: Source[]) {
  const names = new Set<string>();
  for (const m of messages) {
    const who = m.label.split(" · ").at(-1)?.replace(/\(.*\)/, "") ?? "";
    for (const w of who.split(/\s+/)) if (/^[A-Z][a-z]{2,}$/.test(w) && !/^(Field|Note|Team|Admin)$/.test(w)) names.add(w);
  }
  return [...names];
}

const numbersOf = (s: string) => [...numbersIn(s), ...wordNumbersIn(s).map((w) => w.value)];

/** Why a fact cannot be used, or null when it passes every check. */
export function checkFact(f: Fact, src: Built, names: string[]): DropReason | null {
  const m = src.map[f.from];
  if (!m || m.kind !== "message") return "unknown-message";
  if (!f.text || f.text.split(/\s+/).length > 40) return "off-topic";
  const ev = norm(f.evidence);
  if (ev.split(" ").length < 3 || !norm(m.text).includes(ev)) return "evidence-not-in-message";
  const inEvidence = numbersOf(f.evidence);
  if (numbersOf(f.text).some((n) => !inEvidence.some((e) => Number(e) === Number(n)))) return "number-not-in-evidence";
  const said = f.type === "story" ? f.evidence : f.text;
  if (names.some((n) => new RegExp(`\\b${n}\\b`).test(said))) return "names-a-person";
  return null;
}

// "WhatsApp · 9 Feb · Kavita (Volunteer, Vijay Nagar)" → "Shared by: Volunteer, Vijay Nagar"
const sharedBy = (m: Source) => {
  const role = m.label.match(/\(([^)]+)\)\s*$/)?.[1];
  return role ? `Shared by: ${role}` : m.label.startsWith("Field note") ? "From the field notes" : "Shared by a team member";
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The figures worth showing at a glance: the AI's pick if valid, otherwise the first useful ones. */
function keyFigures(raw: unknown, src: Built) {
  const ok = (id: string) => {
    const s = src.map[id];
    return !!s && s.kind === "calc" && !!s.figure && !s.figure.average && !!s.totals?.length;
  };
  const picked = [...new Set(arr(obj(raw).key).map((v) => str(v, 10).toUpperCase()))].filter(ok);
  if (picked.length) return picked.slice(0, 3);
  return src.calcs
    .filter((c) => ok(c.id) && !/planned|target/i.test(c.figure!.name))
    .map((c) => c.id)
    .slice(0, 3);
}

/** Gaps found by code, said plainly. Many gaps become two lines, so they never crowd the page. */
function gapLines(gaps: Source[]): Claim[] {
  if (gaps.length <= 2) return gaps.map((g) => ({ text: g.text, refs: [g.id] }));
  return [
    { text: gaps[0].text, refs: [gaps[0].id] },
    { text: `The sheet has ${gaps.length - 1} other entries that are not filled in yet.`, refs: gaps.slice(1).map((g) => g.id) },
  ];
}

function periodOf(src: Built) {
  const [a, b] = [src.periods[0], src.periods.at(-1)];
  const y = (p: string) => (src.year && !/\d{4}/.test(p) ? ` ${src.year}` : "");
  if (a) return a === b ? `${a}${y(a)}` : `${a}–${b}${y(b!)}`;
  const from = src.messages[0]?.label.split(" · ")[1];
  const to = src.messages.at(-1)?.label.split(" · ")[1];
  return from && to && !src.messages[0].label.startsWith("Field note") ? `${from} – ${to}${src.year ? ` ${src.year}` : ""}` : "";
}

/** Two plain sentences written by code: used when the AI's summary is missing or fails a check. */
function codeSummary(key: string[], src: Built, challenge?: Claim): Claim {
  const parts: string[] = [];
  const refs: string[] = [];
  const f = key.map((id) => src.map[id]).find((s) => s?.figure?.like?.change != null);
  if (f) {
    const { name, like, place } = f.figure!;
    const ch = like!.change!;
    parts.push(
      Math.round(ch) === 0
        ? `${cap(name)} stayed about the same from ${like!.from} to ${like!.to} in the same ${like!.places} ${place}s.`
        : `${cap(name)} went ${ch > 0 ? "up" : "down"} ${Math.abs(Math.round(ch))}% from ${like!.from} to ${like!.to} in the same ${like!.places} ${place}s.`,
    );
    refs.push(f.id);
  }
  if (challenge) {
    parts.push(challenge.text);
    refs.push(...challenge.refs);
  }
  if (!parts.length) parts.push("This update is based on the team's own messages and programme sheet.");
  return { text: parts.join(" "), refs };
}

export type Dropped = { fact: Fact; reason: DropReason };

// A summary that says one thing caused another is a guess, not a fact: code writes the summary instead.
const CAUSE = /\b(because|due to|thanks to|led to|leads to|leading to|resulted|results in|caused|causing|hinder\w*|so that|as a result|driven by|helped|improved by)\b/i;

/**
 * Builds the report from the AI's facts and the code's own figures.
 * meta: what the user typed above the boxes, which always wins.
 */
export function toReport(raw: unknown, src: Built, meta: { org?: string; period?: string } = {}) {
  const names = senderNames(src.messages);
  const used: Fact[] = [];
  const dropped: Dropped[] = [];
  for (const f of readFacts(raw)) {
    const reason = checkFact(f, src, names) ?? (used.some((u) => repeats(u.text, f.text)) ? "repeat" : null);
    if (reason) dropped.push({ fact: f, reason });
    else used.push(f);
  }
  const of = (type: FactType, max: number): Claim[] =>
    used
      .filter((f) => f.type === type)
      .slice(0, max)
      .map((f) => ({ text: f.text, refs: [f.from] }));

  const stories: Story[] = used
    .filter((f) => f.type === "story")
    .slice(0, 2)
    .map((f) => ({ quote: unwrap(shortQuote(f.evidence)), who: sharedBy(src.map[f.from]), ref: f.from }));

  const key = keyFigures(raw, src);
  const challenges = [...of("challenge", 3), ...gapLines(src.gaps)];

  // The AI's two-sentence summary is kept only if it passes the number checks; otherwise code writes it.
  const s = obj(obj(raw).summary);
  const summary: Claim = { text: prose(s.text, 400), refs: refs(s.refs) };
  const checked = summary.text ? checkClaim(summary, src.map) : null;
  const fair =
    checked && checked.status !== "unchecked" && checked.refs.length && !CAUSE.test(summary.text) && summary.text.split(/[.!?](\s|$)/).filter((x) => x?.trim()).length <= 3;
  const headline = fair ? summary : codeSummary(key, src, challenges[0]);

  const report: Report = {
    title: meta.org || "Programme update",
    period: meta.period || periodOf(src),
    headline,
    did: of("activity", 4),
    reached: of("reach", 3),
    changed: of("progress", 3),
    stories,
    challenges,
    next: of("plan", 3),
    key,
  };
  return { report, used: used.length, dropped };
}
