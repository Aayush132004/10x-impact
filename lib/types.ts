// Shared shapes between the API route and the page.

export type SourceKind = "message" | "row" | "calc" | "gap";

/** One piece of the user's own data that a report line can point back to. */
export type Source = {
  id: string; // e.g. W12, S5, C3, G2
  kind: SourceKind;
  label: string; // short, human: "WhatsApp · 12 Mar · Rahul (Field Coord, Yerawada)"
  text: string; // the original text, shown when the user taps the chip
};

export type CheckStatus = "checked" | "unchecked" | "no-numbers";

export type Claim = {
  text: string;
  refs: string[];
  status?: CheckStatus;
  /** Numbers in the text we could not find in the cited sources. */
  badNumbers?: string[];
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
  provider?: string;
  counts: { messages: number; rows: number; numbersChecked: number; numbersFlagged: number };
  notice?: string;
};
