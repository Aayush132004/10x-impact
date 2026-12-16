// Shared shapes between the API route and the page.

export type SourceKind = "message" | "row" | "calc" | "gap";

/** One piece of the user's own data that a report line can point back to. */
export type Source = {
  id: string; // e.g. W12, S5, C3, G2
  kind: SourceKind;
  label: string; // short, human: "WhatsApp · 12 Mar · Rahul (Field Coord, Yerawada)"
  text: string; // the original text, shown when the user taps the chip
  /** For calculated totals: each period's total and how many places it covers, to catch unfair comparisons. */
  totals?: { period: string; value: number; reported: number }[];
  /** For calculated totals: what the report's "key figures" need, worked out by code. */
  figure?: Figure;
};

export type Lang = "en" | "hi";

export type Figure = {
  name: string; // the column, e.g. "children enrolled"
  average: boolean; // an "avg" column added across places: not shown as a key figure
  of: number; // how many places there are in all
  place: string; // what a place is called, e.g. "centre"
  like?: { from: string; to: string; a: number; b: number; change: number | null; places: number };
};

export type CheckStatus = "checked" | "unchecked" | "no-numbers";

export type Claim = {
  text: string;
  refs: string[];
  status?: CheckStatus;
  /** Numbers in the text we could not find in the cited sources. */
  badNumbers?: string[];
  /** Why the line needs checking when it is not about a missing number. The page words it. */
  reason?: "mixed-base";
};

export type Story = {
  quote: string;
  who: string;
  ref: string;
  /** true when the quote really appears in the cited message. */
  exact?: boolean;
};

export type Question = { question: string; why: string; refs: string[] };

export type Report = {
  title: string;
  period: string;
  headline: Claim;
  did: Claim[];
  reached: Claim[];
  changed: Claim[];
  stories: Story[];
  missing: Claim[];
  questions: Question[];
};

export type ReportResponse = {
  report: Report;
  sources: Record<string, Source>;
  mode: "live" | "saved";
  /** The language the report is written in (the saved example is always English). */
  lang: Lang;
  provider?: string;
  counts: { messages: number; rows: number; numbersChecked: number; numbersFlagged: number };
  notice?: string;
};
