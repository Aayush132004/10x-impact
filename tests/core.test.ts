// Sheet maths and the number checker, on a fixed made-up reading-club fixture (tests/fixtures/reading-*).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildSources, prose, shortQuote } from "../lib/build";
import { parseNotes, summariseNotes } from "../lib/notes";
import { describeSheet, parseSheet } from "../lib/sheet";
import { checkClaim } from "../lib/verify";

const NOTES = readFileSync("tests/fixtures/reading-whatsapp.txt", "utf8");
const SHEET = readFileSync("tests/fixtures/reading-sheet.csv", "utf8");
const src = buildSources(NOTES, SHEET);
const enrolled = src.list.find((s) => s.label.endsWith("children enrolled"))!;

test("chat and sheet are parsed into messages and rows", () => {
  assert.equal(src.messages.length, 24);
  assert.equal(src.rows.length, 23);
  assert.match(src.messages[17].label, /10 Mar · Rahul/);
});

test("comparing totals that cover a different number of centres is flagged; same centres is not", () => {
  const t = enrolled.totals!;
  const unfair = checkClaim({ text: `Enrolment grew from ${t[0].value} to ${t.at(-1)!.value}.`, refs: [enrolled.id] }, src.map);
  assert.equal(unfair.reason, "mixed-base");
  const held = src.list.find((s) => s.label.endsWith("sessions held"))!;
  assert.equal(checkClaim({ text: "78 sessions were held in March, compared to 90 in January.", refs: [held.id] }, src.map).reason, "mixed-base");
  const fair = checkClaim({ text: "In the 7 centres we can compare, enrolment grew from 132 to 182 (+37.9%).", refs: [enrolled.id] }, src.map);
  assert.equal(fair.status, "checked");
});

test("number words are checked like digits; fractions are not counts", () => {
  assert.equal(checkClaim({ text: "Seven centres sent figures both months.", refs: [enrolled.id] }, src.map).status, "checked");
  const bad = checkClaim({ text: "Four centres finished the test.", refs: [enrolled.id] }, src.map);
  assert.deepEqual(bad.badNumbers, ["Four"]);
  assert.equal(checkClaim({ text: "One boy said he reads the paper now.", refs: [enrolled.id] }, src.map).status, "no-numbers");
  for (const text of ["About two-thirds came.", "About two‑thirds came."])
    assert.equal(checkClaim({ text, refs: ["C8"] }, src.map).status, "no-numbers", text);
  // The message itself may write the number as a word ("Two kittens found…"): that is not a made-up number.
  const said = { W1: { id: "W1", kind: "message", label: "Neha", text: "Two kittens found in a drain" } } as const;
  assert.equal(checkClaim({ text: "Two kittens were found in a drain.", refs: ["W1"] }, said).status, "checked");
  assert.equal(checkClaim({ text: "2 kittens were found in a drain.", refs: ["W1"] }, said).status, "checked");
  assert.deepEqual(checkClaim({ text: "Three kittens were found.", refs: ["W1"] }, said).badNumbers, ["Three"]);
});

test("a made-up number is flagged, a real or rounded one is checked", () => {
  assert.equal(checkClaim({ text: "Enrolment reached 182 children.", refs: [enrolled.id] }, src.map).status, "checked");
  assert.deepEqual(checkClaim({ text: "Enrolment reached 250 children.", refs: [enrolled.id] }, src.map).badNumbers, ["250"]);
  assert.equal(checkClaim({ text: "Reading levels rose 40%.", refs: ["Z9"] }, src.map).status, "unchecked");
  assert.equal(checkClaim({ text: "About 34% read at level.", refs: ["C9"] }, src.map).status, "checked");
  assert.equal(checkClaim({ text: "About 36% read at level.", refs: ["C9"] }, src.map).status, "unchecked");
});

test("growth is worked out in code, for the same centres, and said in plain words", () => {
  assert.match(enrolled.text, /132 → 182, a change of \+37\.9%/);
  assert.equal(
    enrolled.show,
    "Children enrolled: Jan 150, Feb 179, Mar 182. Not every centre sent figures every month. In the same 7 centres, Jan to Mar: 132 → 182 (up 37.9%).",
  );
});

test("sheet gaps are found by code and said plainly", () => {
  const gaps = src.gaps.map((g) => g.text);
  assert.ok(gaps.includes("No figures yet from Kothrud for Mar."));
  assert.ok(gaps.includes("Children assessed was not filled in for Feb."));
  assert.ok(gaps.includes("Hadapsar has no children assessed or children reading at level figures for Mar."));
});

test("free-form notes fall back to paragraphs; the paste screen says what it read", () => {
  const notes = parseNotes("Visited school A today.\n\nTeacher absent at school B.");
  assert.equal(notes[1].label, "Field note 2");
  assert.deepEqual(summariseNotes(NOTES), { kind: "chat", count: 24, people: 5, from: "6 Jan", to: "31 Mar" });
  const info = describeSheet(parseSheet(SHEET));
  assert.deepEqual([info.rows, info.cols, info.blankCells], [23, 8, 18]);
});

test("AI text is cleaned: ids out, Devanagari digits read, survey words and 'data' replaced", () => {
  assert.equal(prose("Enrolment rose 37.9% (C3) in the 7 centres we can compare (C3, C1)."), "Enrolment rose 37.9% in the 7 centres we can compare.");
  assert.equal(prose("Message W18 says Yerawada has 35 kids."), "A message says Yerawada has 35 kids.");
  assert.equal(prose("C7 shows a decline."), "The figures show a decline.");
  assert.equal(prose("Enrolment went from १३२ to १८२."), "Enrolment went from 132 to 182.");
  assert.equal(prose("Baseline tests done; end-line pending."), "Start-of-term tests done; end-of-term pending.");
  assert.equal(prose("No March data yet; February data is blank."), "No March figures yet; February figures are blank.");
});

test("a quote keeps the person's own words, not the whole message", () => {
  assert.equal(shortQuote(src.map.W19.text), "didi ab main akhbaar padh leta hoon (I can read the newspaper now)");
  assert.equal(shortQuote('Warje one boy said "didi ab main akhbaar padh leta hoon'), "didi ab main akhbaar padh leta hoon");
  // a book title in quote marks is not someone's words
  assert.match(shortQuote(src.map.W7.text), /^A girl from Class 3/);
});
