import type { Claim, Report, Source } from "./types";

const NUM = /\d+(?:,\d{3})*(?:\.\d+)?/g;

export const numbersIn = (s: string) => (s.match(NUM) ?? []).map((n) => n.replace(/,/g, ""));

/** Is `claimed` the same number as `found`, allowing for normal rounding (34% for 34.4%)? */
function sameNumber(claimed: string, found: string) {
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
  const nums = numbersIn(claim.text);
  if (!nums.length) return { ...claim, refs, status: "no-numbers" };
  const pool = refs.flatMap((r) => numbersIn(sources[r].text + " " + sources[r].label));
  const bad = nums.filter((n) => !pool.some((p) => sameNumber(n, p)));
  return { ...claim, refs, status: bad.length ? "unchecked" : "checked", badNumbers: bad.length ? bad : undefined };
}

const norm = (s: string) =>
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
    missing: report.missing.map(check),
    stories: report.stories
      .filter((s) => sources[s.ref])
      .map((s) => ({ ...s, exact: norm(sources[s.ref].text).includes(norm(s.quote)) })),
    questions: report.questions.map((q) => ({ ...q, refs: q.refs.filter((r) => sources[r]) })),
  };
  const all = [out.headline, ...out.did, ...out.reached, ...out.changed, ...out.missing];
  const withNums = all.filter((c) => c.status !== "no-numbers");
  return {
    report: out,
    numbersChecked: withNums.filter((c) => c.status === "checked").length,
    numbersFlagged: withNums.filter((c) => c.status === "unchecked").length,
  };
}
