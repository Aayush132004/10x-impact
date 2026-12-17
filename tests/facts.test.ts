// The AI only hands back facts; code checks each one and builds the report (Animal Helper example data).
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSources, checkFact, senderNames, toReport } from "../lib/build";
import { SAMPLE_NOTES, SAMPLE_SHEET } from "../lib/sample";
import { verifyReport } from "../lib/verify";
import type { Fact } from "../lib/types";
import saved from "../data/sample-report.json";

const src = buildSources(SAMPLE_NOTES, SAMPLE_SHEET);
const names = senderNames(src.messages);
const fact = (f: Partial<Fact>): Fact => ({ from: "W3", type: "activity", text: "", evidence: "", ...f });

test("the example is read: 22 messages, 14 rows, and the sheet's gaps", () => {
  assert.equal(src.messages.length, 22);
  assert.equal(src.rows.length, 14);
  assert.deepEqual(src.gaps.map((g) => g.text), ["No figures yet from Sudama Nagar for Mar.", "Rajwada has no adoptions figure for Feb."]);
  assert.deepEqual(names.sort(), ["Imran", "Kavita", "Neha", "Priya", "Rohan", "Sunil"]);
});

test("a fact is used only when its words are really in the message it names", () => {
  const good = fact({ text: "An anti-rabies drive at Palasia market vaccinated 80 dogs.", evidence: "Anti-rabies drive done at Palasia market. 80 dogs vaccinated" });
  assert.equal(checkFact(good, src, names), null);
  assert.equal(checkFact({ ...good, evidence: "Anti-rabies drive done at Palasia market. 90 dogs vaccinated" }, src, names), "evidence-not-in-message");
  assert.equal(checkFact({ ...good, from: "W4" }, src, names), "evidence-not-in-message");
  assert.equal(checkFact({ ...good, from: "W99" }, src, names), "unknown-message");
  assert.equal(checkFact({ ...good, from: "C1" }, src, names), "unknown-message");
});

test("a number that is not in the evidence, or a person's name, keeps a fact out", () => {
  const ev = "Anti-rabies drive done at Palasia market. 80 dogs vaccinated";
  assert.equal(checkFact(fact({ text: "About 85 dogs were vaccinated at Palasia.", evidence: ev }), src, names), "number-not-in-evidence");
  assert.equal(checkFact(fact({ text: "Two hundred dogs were vaccinated.", evidence: ev }), src, names), "number-not-in-evidence");
  assert.equal(checkFact(fact({ text: "Rohan vaccinated 80 dogs at Palasia.", evidence: ev }), src, names), "names-a-person");
  // a Hinglish message, said in English, passes
  const w5 = fact({ from: "W5", type: "challenge", text: "In Bhawarkua, a car hit 2 dogs and one survived.", evidence: "Bhawarkua mein 2 dogs ko car ne hit kiya, one survived" });
  assert.equal(checkFact(w5, src, names), null);
});

test("the report is put together by code from checked facts", () => {
  const { report, used, dropped } = toReport(
    {
      facts: [
        { from: "W3", type: "activity", text: "An anti-rabies drive at Palasia market vaccinated 80 dogs.", evidence: "Anti-rabies drive done at Palasia market. 80 dogs vaccinated" },
        { from: "W3", type: "activity", text: "Palasia market drive vaccinated 80 dogs against rabies.", evidence: "80 dogs vaccinated, sabko collar tag bhi lagaya" },
        { from: "W9", type: "story", text: "A family adopted Brownie.", evidence: "The family came back and said \"ab ye hamare ghar ka sadasya hai\"" },
        { from: "W21", type: "plan", text: "The team needs 2 more night volunteers for Rajwada.", evidence: "We need 2 more night volunteers for Rajwada" },
        { from: "W8", type: "challenge", text: "Rajwada missed some night calls.", evidence: "We missed some because only 3 people are on night duty" },
        { from: "W10", type: "reach", text: "500 students joined a school session.", evidence: "60 students learned how to be safe around street dogs" },
      ],
      summary: { text: "Anti-rabies shots went up 45% in the same 4 areas.", refs: ["C4"] },
      key: ["C4", "C6", "Z1"],
    },
    src,
  );
  assert.equal(used, 3);
  assert.deepEqual(dropped.map((d) => d.reason).sort(), ["evidence-not-in-message", "number-not-in-evidence", "repeat"]);
  assert.deepEqual(report.did.map((c) => c.refs), [["W3"]]);
  assert.equal(report.stories[0].quote, "ab ye hamare ghar ka sadasya hai");
  assert.equal(report.stories[0].who, "Shared by: Volunteer, Vijay Nagar");
  assert.deepEqual(report.next.map((c) => c.text), ["The team needs 2 more night volunteers for Rajwada."]);
  assert.deepEqual(report.challenges.map((c) => c.refs[0]), ["G1", "G2"]);
  assert.deepEqual(report.key, ["C4", "C6"]);
  assert.equal(report.headline.text, "Anti-rabies shots went up 45% in the same 4 areas.");
  assert.equal(report.title, "Programme update");
  assert.equal(report.period, "Jan–Mar 2026");
  assert.equal(verifyReport(report, src.map).numbersFlagged, 0);
});

test("a summary that fails a check is replaced by one written by code", () => {
  const unfair = toReport({ facts: [], summary: { text: "Anti-rabies shots rose from 400 to 515.", refs: ["C4"] }, key: ["C4"] }, src).report;
  assert.equal(unfair.headline.text, "Anti rabies shots went up 45% from Jan to Mar in the same 4 areas. No figures yet from Sudama Nagar for Mar.");
  const made = toReport({ facts: [], summary: { text: "We rescued 900 animals.", refs: ["C3"] } }, src).report;
  assert.doesNotMatch(made.headline.text, /900/);
  assert.equal(verifyReport(made, src.map).numbersFlagged, 0);
});

test("whatever the AI returns, the report is safe and the gaps are there", () => {
  for (const raw of [null, "text", { facts: "not a list", summary: 5, key: "C1" }, { facts: [{ from: 3, type: "magic" }] }]) {
    const { report } = toReport(raw, src, { org: "Animal Helper", period: "Q1 2026" });
    assert.equal(report.title, "Animal Helper");
    assert.equal(report.period, "Q1 2026");
    assert.equal(report.challenges.length, 2);
    assert.equal(report.key.length, 3);
    assert.equal(verifyReport(report, src.map).numbersFlagged, 0);
  }
});

test("the saved example report passes every check", () => {
  const { report, dropped } = toReport(saved, src, { org: "Animal Helper" });
  const v = verifyReport(report, src.map);
  assert.equal(v.numbersFlagged, 0);
  assert.ok(v.report.stories.every((s) => s.exact));
  assert.ok(report.did.length >= 2 && report.next.length >= 1, "the saved example should have highlights and next steps");
  assert.equal(dropped.length, 0, JSON.stringify(dropped));
});

test("a summary that guesses at cause and effect is replaced by code's summary", () => {
  const r = toReport({ facts: [], summary: { text: "Shots rose 45% because of the new drive.", refs: ["C4"] }, key: ["C4"] }, src).report;
  assert.match(r.headline.text, /^Anti rabies shots went up 45%/);
});

test("messages in any language: digits in other scripts are read as numbers", () => {
  const chat = [
    "[05/01/26, 9:00 am] Asha (Volunteer, Indore): आज १५० कुत्तों को टीका लगाया",
    "[06/01/26, 9:00 am] Rina (Volunteer, Kolkata): আজ ১২টি বিড়াল উদ্ধার করা হয়েছে",
  ].join("\n");
  const s = buildSources(chat, "");
  const n = senderNames(s.messages);
  const hi = fact({ from: "W1", text: "150 dogs were vaccinated today.", evidence: "आज १५० कुत्तों को टीका लगाया" });
  assert.equal(checkFact(hi, s, n), null);
  assert.equal(checkFact({ ...hi, text: "160 dogs were vaccinated today." }, s, n), "number-not-in-evidence");
  const bn = fact({ from: "W2", text: "12 cats were rescued today.", evidence: "আজ ১২টি বিড়াল উদ্ধার করা হয়েছে" });
  assert.equal(checkFact(bn, s, n), null);
});
