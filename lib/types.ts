// Shared shapes between the API route and the page.

export type SourceKind = "message" | "row" | "calc" | "gap";

/** One piece of the user's own data that a report line can point back to. */
export type Source = {
  id: string; // e.g. W12, S5, C3, G2
  kind: SourceKind;
  label: string; // short, human: "WhatsApp · 12 Mar · Rahul (Field Coord, Yerawada)"
  text: string; // the original text, as the AI reads it
  /** The same thing in plain words for people, when `text` is written for the AI (calculated figures). */
  show?: string;
  /** For calculated totals: each period's total and how many places it covers, to catch unfair comparisons. */
  totals?: { period: string; value: number; reported: number }[];
  /** For calculated totals: what the report's "key figures" need, worked out by code. */
  figure?: Figure;
};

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

export type Report = {
  title: string;
  period: string;
  headline: Claim;
  did: Claim[];
  reached: Claim[];
  changed: Claim[];
  stories: Story[];
  /** Problems the team faced, and figures that are not in yet. */
  challenges: Claim[];
  /** What the team plans or needs next, as the messages say. */
  next: Claim[];
  /** Ids of the calculated figures shown "at a glance". */
  key: string[];
};

export type FactType = "activity" | "reach" | "progress" | "challenge" | "plan" | "story";

/** One thing the AI read in one message, with the exact words that prove it. */
export type Fact = { from: string; type: FactType; text: string; evidence: string };

/** Why a fact from the AI was not used. */
export type DropReason = "unknown-message" | "evidence-not-in-message" | "number-not-in-evidence" | "names-a-person" | "off-topic" | "repeat";

export type ReportResponse = {
  report: Report;
  sources: Record<string, Source>;
  mode: "live" | "saved";
  provider?: string;
  counts: {
    messages: number;
    rows: number;
    numbersChecked: number;
    numbersFlagged: number;
    /** Facts the AI gave that passed every check, and those left out. */
    factsUsed?: number;
    factsDropped?: number;
  };
  notice?: string;
};
