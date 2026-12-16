import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSources, toReport } from "../lib/build";
import { parseNotes, summariseNotes } from "../lib/notes";
import { SYSTEM_PROMPT, systemPrompt } from "../lib/prompt";
import { SAMPLE_NOTES, SAMPLE_SHEET } from "../lib/sample";
import { describeSheet, parseSheet } from "../lib/sheet";
import { checkClaim, verifyReport } from "../lib/verify";
import saved from "../data/sample-report.json";

const src = buildSources(SAMPLE_NOTES, SAMPLE_SHEET);

test("sample data is parsed into messages and rows", () => {
  assert.equal(src.messages.length, 24);
  assert.equal(src.rows.length, 23);
  assert.match(src.messages[17].label, /10 Mar · Rahul/);
});

test("comparing totals that cover a different number of centres is flagged; like-for-like is not", () => {
  const enrolled = src.list.find((s) => s.label.endsWith("children enrolled"))!;
  const t = enrolled.totals!;
  const a = t[0];
  const b = t[t.length - 1];
  assert.notEqual(a.reported, b.reported, "sample data should have a centre missing in one month");
  const unfair = checkClaim({ text: `Enrolment grew from ${a.value} to ${b.value}.`, refs: [enrolled.id] }, src.map);
  assert.equal(unfair.status, "unchecked");
  assert.equal(unfair.reason, "mixed-base");
  // A like-for-like figure (7 centres) put next to a month total (8 centres) is just as unfair.
  const mixed = checkClaim({ text: "78 sessions were held in March, compared to 90 in January.", refs: [src.list.find((s) => s.label.endsWith("sessions held"))!.id] }, src.map);
  assert.equal(mixed.reason, "mixed-base");
  const fair = checkClaim({ text: "In the 7 centres we can compare, enrolment grew from 132 to 182 (+37.9%).", refs: [enrolled.id] }, src.map);
  assert.equal(fair.status, "checked");
  assert.equal(fair.reason, undefined);
});

test("Hindi: the prompt keeps digits, Devanagari digits are still checked, gaps are in Hindi", () => {
  assert.match(systemPrompt("hi"), /0-9 digits/);
  assert.equal(systemPrompt("en"), SYSTEM_PROMPT);
  const hiSrc = buildSources(SAMPLE_NOTES, SAMPLE_SHEET, "hi");
  assert.match(hiSrc.gaps[0].text, /पंक्ति नहीं है/);
  const enrolled = hiSrc.list.find((s) => s.label.endsWith("children enrolled"))!;
  const r = toReport({ did: [{ text: "७ सेंटर में नामांकन १३२ से १८२ हुआ।", refs: [enrolled.id] }] }, []);
  assert.equal(r.did[0].text, "7 सेंटर में नामांकन 132 से 182 हुआ।");
  assert.equal(checkClaim(r.did[0], hiSrc.map).status, "checked");
});

test("source ids written as words are reworded, not left in the text", () => {
  const r = toReport(
    {
      did: [{ text: "Message W18 says Yerawada has 35 kids.", refs: ["W18"] }],
      questions: [
        { question: "Why?", why: "C7 shows a 13.1-point decline, but the data give no reason.", refs: ["C7"] },
        { question: "How?", why: "Messages W14 and W23 note many new children.", refs: ["W14"] },
      ],
    },
    [],
  );
  assert.equal(r.did[0].text, "A message says Yerawada has 35 kids.");
  assert.equal(r.questions[0].why, "The data show a 13.1-point decline, but the data give no reason.");
  assert.equal(r.questions[1].why, "Messages note many new children.");
});

test("number words are checked like digits", () => {
  const enrolled = src.list.find((s) => s.label.endsWith("children enrolled"))!;
  assert.equal(checkClaim({ text: "Seven centres sent data both months.", refs: [enrolled.id] }, src.map).status, "checked");
  const bad = checkClaim({ text: "Four centres finished endline tests.", refs: [enrolled.id] }, src.map);
  assert.equal(bad.status, "unchecked");
  assert.deepEqual(bad.badNumbers, ["Four"]);
  assert.equal(checkClaim({ text: "One boy said he reads the paper now.", refs: [enrolled.id] }, src.map).status, "no-numbers");
});

test("growth is calculated like-for-like in code", () => {
  const enrolled = src.list.find((s) => s.label.endsWith("children enrolled"))!;
  assert.match(enrolled.text, /132 → 182, a change of \+37\.9%/);
});

test("spreadsheet gaps are found without the AI", () => {
  const gaps = src.gaps.map((g) => g.text).join(" | ");
  assert.match(gaps, /No row at all for Kothrud in Mar/);
  assert.match(gaps, /Hadapsar, Mar: children assessed and children reading at level are blank/);
});

test("a made-up number is flagged, a real one is checked", () => {
  const ok = checkClaim({ text: "Enrolment reached 182 children.", refs: ["C3"] }, src.map);
  assert.equal(ok.status, "checked");
  const bad = checkClaim({ text: "Enrolment reached 250 children.", refs: ["C3"] }, src.map);
  assert.equal(bad.status, "unchecked");
  assert.deepEqual(bad.badNumbers, ["250"]);
  const noRef = checkClaim({ text: "Reading levels rose 40%.", refs: ["Z9"] }, src.map);
  assert.equal(noRef.status, "unchecked");
});

test("rounding of a calculated figure is accepted (34% for 34.4%)", () => {
  assert.equal(checkClaim({ text: "About 34% read at level.", refs: ["C9"] }, src.map).status, "checked");
  assert.equal(checkClaim({ text: "About 36% read at level.", refs: ["C9"] }, src.map).status, "unchecked");
});

test("saved sample report passes every check and keeps code-found gaps", () => {
  const v = verifyReport(toReport(saved, src.gaps), src.map);
  assert.equal(v.numbersFlagged, 0);
  assert.ok(v.numbersChecked >= 10);
  assert.ok(v.report.stories.every((s) => s.exact));
  assert.match(v.report.missing[0].text, /Kothrud/);
});

test("free-form notes fall back to paragraphs", () => {
  const notes = parseNotes("Visited school A today.\n\nTeacher absent at school B.");
  assert.equal(notes.length, 2);
  assert.equal(notes[1].label, "Field note 2");
});

test("the paste screen describes what it read", () => {
  assert.deepEqual(summariseNotes(SAMPLE_NOTES), { kind: "chat", count: 24, people: 5, from: "6 Jan", to: "31 Mar" });
  assert.deepEqual(summariseNotes("Visited school A.\n\nTeacher absent."), { kind: "notes", count: 2 });
  const info = describeSheet(parseSheet(SAMPLE_SHEET));
  assert.equal(info.rows, 23);
  assert.equal(info.cols, 8);
  assert.deepEqual(info.periods, ["Jan", "Feb", "Mar"]);
  // Feb: 8 centres × 2 test columns, plus Hadapsar's 2 blank cells in Mar
  assert.equal(info.blankCells, 18);
});

test("source ids written inside a sentence are taken out before checking", () => {
  const r = toReport({ did: [{ text: "Enrolment rose 37.9% (C3) in the 7 centres we can compare (C3, C1).", refs: ["C3"] }] }, []);
  assert.equal(r.did[0].text, "Enrolment rose 37.9% in the 7 centres we can compare.");
  // Before this, the "3" and "1" of the ids were checked as numbers and the line was wrongly flagged.
  assert.equal(checkClaim(r.did[0], src.map).status, "checked");
});

test("a model line that only repeats a code-found gap is dropped", () => {
  const r = toReport(
    {
      missing: [
        { text: "Kothrud did not report in March.", refs: ["G1"] },
        { text: "Yerawada: a message says 35 children, the sheet says 30.", refs: ["W18", "S17"] },
      ],
    },
    src.gaps,
  );
  assert.equal(r.missing.length, src.gaps.length + 1);
  assert.match(r.missing.at(-1)!.text, /Yerawada/);
});

test("untrusted model output is coerced safely", () => {
  const r = toReport({ did: "not a list", headline: 5, stories: [{ quote: "x" }] }, []);
  assert.deepEqual(r.did, []);
  assert.equal(r.headline.text, "");
  assert.equal(r.stories.length, 0);
});
