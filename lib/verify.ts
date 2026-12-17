import type { Claim, Report, Source } from "./types";

const NUM = /\d+(?:,\d{3})*(?:\.\d+)?/g;

// Where "0" sits in each script's digits: Arabic, Persian, Devanagari, Bengali, Gurmukhi, Gujarati, Odia, Tamil,
// Telugu, Kannada, Malayalam, Sinhala, Thai, Myanmar, full-width. A message may write १५० or ১৫০ for 150.
const ZEROS = [0x660, 0x6f0, 0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66, 0xde6, 0xe50, 0x1040, 0xff10];

/** Digits from other scripts as 0-9, so "१५० कुत्ते" is checked as 150. */
export const asciiDigits = (s: string) =>
  s.replace(/\p{Nd}/gu, (d) => {
    const c = d.codePointAt(0)!;
    const zero = ZEROS.find((z) => c >= z && c <= z + 9);
    return zero === undefined ? d : String(c - zero);
  });

export const numbersIn = (s: string) => (asciiDigits(s).match(NUM) ?? []).map((n) => n.replace(/,/g, ""));

/** Is `claimed` the same number as `found`, allowing for normal rounding (34% for 34.4%)? */
export function sameNumber(claimed: string, found: string) {
  const c = Number(claimed);
  const f = Number(found);
  if (c === f) return true;
  const decimals = claimed.split(".")[1]?.length ?? 0;
  return Math.abs(c - f) <= 0.5 / 10 ** decimals + 1e-9;
}

/**
 * Every number in a claim must appear in one of the sources it cites.
 * If it does not, the claim is flagged so the reader can check it —
 * it is never silently removed or silently trusted.
 */
export function checkClaim(claim: Claim, sources: Record<string, Source>): Claim {
  const refs = claim.refs.filter((r) => sources[r]);
  const words = wordNumbersIn(claim.text);
  const nums = [...numbersIn(claim.text), ...words.map((w) => w.value)];
  const rest: Claim = { ...claim };
  delete rest.reason;
  if (!nums.length) return { ...rest, refs, status: "no-numbers", badNumbers: undefined };
  // A source may write the number as a word too ("Two kittens found"), so its number words count as well.
  const pool = refs.flatMap((r) => {
    const t = sources[r].text + " " + sources[r].label;
    return [...numbersIn(t), ...wordNumbersIn(t).map((w) => w.value)];
  });
  const missing = (n: string) => !pool.some((p) => sameNumber(n, p));
  const bad = [...numbersIn(claim.text).filter(missing), ...words.filter((w) => missing(w.value)).map((w) => w.word)];
  const reason = mixedBase(numbersIn(claim.text), refs.map((r) => sources[r]));
  return {
    ...rest,
    refs,
    status: bad.length || reason ? "unchecked" : "checked",
    badNumbers: bad.length ? bad : undefined,
    ...(reason ? { reason } : {}),
  };
}

// Counting words a model writes instead of digits ("four centres"). "one" is left out: "one boy said…" is not a count.
const WORDS = ["two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen",
  "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];
const WORD_NUM = new RegExp(`\\b(${WORDS.join("|")})\\b(?![-\u2010-\u2015])`, "gi");

/** Number words in a sentence, with their value. "two-thirds" and the like are skipped. */
export function wordNumbersIn(s: string) {
  return [...s.matchAll(WORD_NUM)].map((m) => ({ word: m[1], value: String(WORDS.indexOf(m[1].toLowerCase()) + 2) }));
}

/**
 * A line that puts two period totals side by side when those totals cover a different number of places
 * (150 children in Jan from 7 centres, 182 in Mar from 8) makes growth look bigger or smaller than it is.
 * The like-for-like figures in the same source are the fair comparison.
 */
function mixedBase(nums: string[], cited: Source[]): Claim["reason"] {
  for (const s of cited) {
    if (!s.totals || s.totals.length < 2) continue;
    const has = (v: number) => nums.some((n) => sameNumber(n, String(v)));
    // Each number the line uses, with how many places it covers: month totals, and the like-for-like pair.
    const used = s.totals.filter((t) => has(t.value)).map((t) => ({ period: t.period, places: t.reported }));
    const like = s.figure?.like;
    if (like && has(like.a)) used.push({ period: like.from, places: like.places });
    if (like && has(like.b)) used.push({ period: like.to, places: like.places });
    // Two figures from different sets of places in one line ("78 … compared to 90"), whatever months it names.
    if (new Set(used.map((u) => u.places)).size > 1) return "mixed-base";
  }
  return undefined;
}

const COMMON = new Set(("with from that this have will they them their there more most some been were what when also only " +
  "need needs next plan plans team centre centres children child kids sessions session figures until once still about").split(" "));
const contentWords = (s: string) => new Set((s.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter((w) => !COMMON.has(w)));

/** Is this line backed by a message it cites, sharing at least one real word with it? */
export function fromMessage(c: Claim, sources: Record<string, Source>) {
  const msgs = c.refs.map((r) => sources[r]).filter((s) => s?.kind === "message");
  if (!msgs.length) return false;
  const pool = contentWords(msgs.map((m) => m.text).join(" "));
  return [...contentWords(c.text)].some((w) => pool.has(w));
}

export const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

export function verifyReport(report: Report, sources: Record<string, Source>) {
  const check = (c: Claim) => checkClaim(c, sources);
  const out: Report = {
    ...report,
    headline: check(report.headline),
    did: report.did.map(check),
    reached: report.reached.map(check),
    changed: report.changed.map(check),
    challenges: report.challenges.map(check),
    // A next step must come from the team: it cites a message and shares a real word with it.
    next: report.next.filter((c) => fromMessage(c, sources)).map(check),
    stories: report.stories
      .filter((s) => sources[s.ref])
      .map((s) => ({ ...s, exact: norm(sources[s.ref].text).includes(norm(s.quote)) })),
  };
  const all = [out.headline, ...out.did, ...out.reached, ...out.changed, ...out.challenges, ...out.next];
  const withNums = all.filter((c) => c.status !== "no-numbers");
  return {
    report: out,
    numbersChecked: withNums.filter((c) => c.status === "checked").length,
    numbersFlagged: withNums.filter((c) => c.status === "unchecked").length,
  };
}
