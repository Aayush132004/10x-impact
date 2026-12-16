"use client";

import { useEffect, useRef, useState } from "react";
import DisplayMenu from "@/components/DisplayMenu";
import { Icon, Logo } from "@/components/Icons";
import ReportView from "@/components/ReportView";
import SheetPreview from "@/components/SheetPreview";
import { MAX_CHARS } from "@/lib/build";
import { summariseNotes } from "@/lib/notes";
import { SAMPLE_NOTES, SAMPLE_SHEET } from "@/lib/sample";
import { describeSheet, parseSheet } from "@/lib/sheet";
import type { ReportResponse } from "@/lib/types";

type Phase = "paste" | "working" | "report";
const PHASES: Phase[] = ["paste", "working", "report"];

const HEAD: Record<Phase, { title: string; lede: string }> = {
  paste: {
    title: "Make a programme update from your team’s messages",
    lede: "Paste your WhatsApp updates and your spreadsheet. You get a one-page report where every number points back to your own data, and anything missing is shown, not hidden.",
  },
  working: {
    title: "Making your report",
    lede: "This usually takes 10 to 30 seconds. Please keep this page open.",
  },
  report: {
    title: "Your report is ready",
    lede: "Read it once before you share it. Nothing here should surprise the people who sent the updates.",
  },
};

// sessionStorage, not localStorage: pasted updates stay in this tab and are gone when it is closed,
// which matters on a shared office computer.
const KEY = "fnr-inputs";
const PRIVACY =
  "Not saved by this site: it stays in this tab, and is sent once to an AI service to write the report. Please remove children’s names first.";
const same = (a: string, b: string) => a.replace(/\s+/g, " ").trim() === b.replace(/\s+/g, " ").trim();
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export default function Home() {
  const [notes, setNotes] = useState(SAMPLE_NOTES);
  const [sheet, setSheet] = useState(SAMPLE_SHEET);
  const [phase, setPhase] = useState<Phase>("paste");
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [fileNote, setFileNote] = useState("");
  const [result, setResult] = useState<ReportResponse | null>(null);
  const h1 = useRef<HTMLHeadingElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const request = useRef<AbortController | null>(null);
  const shownPhase = useRef(phase);

  // Bring back what was pasted if the page is reloaded.
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(KEY);
      if (!saved) return;
      const v = JSON.parse(saved) as { notes?: unknown; sheet?: unknown };
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore after hydration
      setNotes(typeof v.notes === "string" ? v.notes : "");
      setSheet(typeof v.sheet === "string" ? v.sheet : "");
    } catch {
      // Storage blocked or unreadable: keep the example.
    }
  }, []);

  // On a new step, go back to the top and move focus to the new heading, so screen readers announce it.
  useEffect(() => {
    if (shownPhase.current === phase) return;
    shownPhase.current = phase;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
    h1.current?.focus({ preventScroll: true });
  }, [phase]);

  function setInputs(next: { notes?: string; sheet?: string }) {
    const n = next.notes ?? notes;
    const s = next.sheet ?? sheet;
    setNotes(n);
    setSheet(s);
    setError("");
    setFileNote("");
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ notes: n, sheet: s }));
    } catch {
      // Storage blocked: the boxes still work, they just won't survive a reload.
    }
  }

  // What we read, said back in plain words.
  const notesInfo = notes.trim() ? summariseNotes(notes) : null;
  const parsed = sheet.trim() ? parseSheet(sheet) : null;
  const sheetInfo = parsed?.rows.length ? describeSheet(parsed) : null;
  const msgWord = notesInfo?.kind === "notes" ? "note" : "message";
  const msgCount = notesInfo?.count ?? 0;
  const rowCount = sheetInfo?.rows ?? 0;
  const tooLong = notes.length > MAX_CHARS || sheet.length > MAX_CHARS;
  const ready = msgCount + rowCount > 0 && !tooLong;
  const isSample = same(notes, SAMPLE_NOTES) && same(sheet, SAMPLE_SHEET);
  const isEmpty = !notes.trim() && !sheet.trim();

  const notesStatus = !notesInfo
    ? null
    : notesInfo.kind === "chat"
      ? `${plural(notesInfo.count, "message")} from ${plural(notesInfo.people, "person", "people")}, ${
          notesInfo.from === notesInfo.to ? notesInfo.from : `${notesInfo.from} to ${notesInfo.to}`
        }`
      : `${plural(notesInfo.count, "note")} found`;

  const periods = sheetInfo?.periods ?? [];
  const sheetStatus = sheetInfo
    ? `${plural(sheetInfo.rows, "row")} and ${plural(sheetInfo.cols, "column")}${
        periods.length > 1 ? `, ${periods[0]} to ${periods[periods.length - 1]}` : periods.length ? `, ${periods[0]}` : ""
      }`
    : null;

  const readyText = tooLong
    ? "That is a lot of text. Please paste one month or one quarter at a time."
    : !ready
      ? "Paste your messages or your spreadsheet to begin"
      : msgCount && rowCount
        ? `Ready: ${plural(msgCount, msgWord)} and ${plural(rowCount, "spreadsheet row")}`
        : msgCount
          ? `Ready: ${plural(msgCount, msgWord)}, no spreadsheet`
          : `Ready: ${plural(rowCount, "spreadsheet row")}, no messages`;

  const workSteps = [
    ...(msgCount ? [`Reading ${plural(msgCount, msgWord)}`] : []),
    ...(rowCount ? [`Reading ${plural(rowCount, "spreadsheet row")}`, "Working out totals and changes"] : []),
    "Writing your update",
    "Checking every number against your data",
  ];

  async function makeReport() {
    const ctrl = new AbortController();
    request.current = ctrl;
    setError("");
    setStep(0);
    setPhase("working");
    // The steps move on a timer while we wait; the last one is ticked only when the checked report arrives.
    const timer = setInterval(() => setStep((s) => Math.min(s + 1, workSteps.length - 2)), 900);
    try {
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes, sheet }),
        signal: ctrl.signal,
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Something went wrong. Please try again.");
      clearInterval(timer);
      setStep(workSteps.length);
      await new Promise((r) => setTimeout(r, 600));
      if (ctrl.signal.aborted) return;
      setResult(body as ReportResponse);
      setPhase("report");
    } catch (e) {
      clearInterval(timer);
      if (ctrl.signal.aborted) return;
      setError(
        e instanceof Error && e.message !== "Failed to fetch"
          ? e.message
          : "We could not reach the internet. Please check your connection and try again.",
      );
      setPhase("paste");
    }
  }

  function cancel() {
    request.current?.abort();
    setPhase("paste");
  }

  function loadFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (/\.(xlsx?|ods|numbers)$/i.test(f.name)) {
      setFileNote("That is a spreadsheet file, not a CSV. In Excel or Google Sheets, save or download it as CSV, then upload that.");
      return;
    }
    f.text().then(
      (text) => setInputs({ sheet: text }),
      () => setFileNote("We could not open that file. Please try again, or copy and paste the cells instead."),
    );
  }

  const at = PHASES.indexOf(phase);

  return (
    <div className="app">
      <header className="topbar">
        <div className="wrap topbar-in">
          <span className="brand">
            <Logo />
            Field notes to report
          </span>
          <DisplayMenu />
        </div>
      </header>

      <main className="wrap main">
        <section className="intro" data-phase={phase}>
          <p className="step">
            <span>Step {at + 1} of 3</span>
            <span className="step-bar" aria-hidden="true">
              {PHASES.map((p, i) => (
                <i key={p} data-on={i <= at} />
              ))}
            </span>
          </p>
          <h1 ref={h1} tabIndex={-1}>
            {HEAD[phase].title}
          </h1>
          <p className="lede">{HEAD[phase].lede}</p>
        </section>

        {phase === "paste" && (
          <>
            {error && (
              <div className="pen-alert" role="alert">
                <span className="qm" aria-hidden="true">!</span>
                <p>
                  <strong>We could not make the report.</strong> {error}
                </p>
                {!isSample && (
                  <button type="button" className="btn outline small" onClick={() => setInputs({ notes: SAMPLE_NOTES, sheet: SAMPLE_SHEET })}>
                    Try the example data
                  </button>
                )}
              </div>
            )}

            {isSample ? (
              <div className="banner hl">
                <p>
                  You are looking at <strong>example data</strong>: made up, for an imaginary reading programme in Pune.
                </p>
                <button type="button" className="btn outline" onClick={() => setInputs({ notes: "", sheet: "" })}>
                  Clear both boxes
                </button>
              </div>
            ) : isEmpty ? (
              <div className="banner soft">
                <p>
                  Want to see how it works first? Fill both boxes with <strong>made-up example data</strong>.
                </p>
                <button type="button" className="btn outline" onClick={() => setInputs({ notes: SAMPLE_NOTES, sheet: SAMPLE_SHEET })}>
                  Fill in an example
                </button>
              </div>
            ) : null}

            <div className="sheets">
              <section className="sheet">
                <label htmlFor="notes" className="sheet-label">
                  WhatsApp messages or field notes
                </label>
                <p className="hint" id="notes-hint">
                  Copy from your team group and paste here. Hindi, Marathi or Hinglish is fine.
                </p>
                <details className="help">
                  <summary>How do I copy from WhatsApp?</summary>
                  <ol>
                    <li>
                      Open the group, tap its name, then <strong>Export chat</strong> and <strong>Without media</strong>.
                    </li>
                    <li>Open the file you get and copy everything.</li>
                    <li>Paste it in the box below.</li>
                  </ol>
                </details>
                <textarea
                  id="notes"
                  className="ruled notes"
                  value={notes}
                  onChange={(e) => setInputs({ notes: e.target.value })}
                  spellCheck={false}
                  aria-describedby="notes-hint notes-status"
                  placeholder={"[06/01/26, 6:40 pm] Rahul: Yerawada first session done. 18 bachche aaye…"}
                />
                <div className="status-row">
                  <p className="status" id="notes-status" data-ok={!!notesStatus}>
                    {notesStatus ? (
                      <>
                        <Icon name="tick" className="ok" />
                        {notesStatus}
                      </>
                    ) : (
                      "Nothing pasted yet"
                    )}
                  </p>
                  {notes && !isSample && (
                    <button type="button" className="btn ghost small" onClick={() => setInputs({ notes: "" })}>
                      Clear
                    </button>
                  )}
                </div>
              </section>

              <section className="sheet">
                <label htmlFor="sheet" className="sheet-label">
                  Your spreadsheet
                </label>
                <p className="hint" id="sheet-hint">
                  Select the cells in Excel or Google Sheets, copy, and paste here. Keep the top row with the column names.
                </p>
                <details className="help">
                  <summary>Can I upload a file instead?</summary>
                  <p>
                    Yes. Save the sheet as CSV, then use <strong>Upload a CSV file</strong> below.
                  </p>
                </details>
                <textarea
                  id="sheet"
                  className="ruled table-text"
                  value={sheet}
                  onChange={(e) => setInputs({ sheet: e.target.value })}
                  spellCheck={false}
                  wrap="off"
                  aria-describedby="sheet-hint sheet-status"
                  placeholder={"month, centre, sessions_held, children_enrolled…"}
                />
                <div className="status-row">
                  <p className="status" id="sheet-status" data-ok={!!sheetStatus} data-warn={!!parsed && !sheetInfo}>
                    {sheetStatus ? (
                      <>
                        <Icon name="tick" className="ok" />
                        {sheetStatus}
                      </>
                    ) : parsed ? (
                      "We need the top row with column names, and at least one row under it."
                    ) : (
                      "Nothing pasted yet"
                    )}
                  </p>
                  <span className="status-actions">
                    {sheet && !isSample && (
                      <button type="button" className="btn ghost small" onClick={() => setInputs({ sheet: "" })}>
                        Clear
                      </button>
                    )}
                    <button type="button" className="btn secondary small" onClick={() => fileInput.current?.click()}>
                      <Icon name="upload" />
                      Upload a CSV file
                    </button>
                    <input ref={fileInput} type="file" accept=".csv,.tsv,.txt,text/csv" onChange={loadFile} hidden />
                  </span>
                </div>
                {fileNote && (
                  <p className="pen-note" role="alert">
                    {fileNote}
                  </p>
                )}
                {parsed && sheetInfo && <SheetPreview sheet={parsed} info={sheetInfo} />}
              </section>
            </div>
            {/* On phones the privacy note sits here instead of in the action bar, so the bar stays small. */}
            <p className="privacy-inline">{PRIVACY}</p>
          </>
        )}

        {phase === "working" && (
          <div className="sheet working">
            <ol className="checklist">
              {workSteps.map((s, i) => {
                const state = i < step ? "done" : i === step ? "now" : "todo";
                return (
                  <li key={s} data-state={state}>
                    <span className="check" aria-hidden="true">
                      {state === "done" ? <Icon name="tick" className="ok" /> : <span className={state === "now" ? "spinner" : "todo"} />}
                    </span>
                    {s}
                  </li>
                );
              })}
            </ol>
            <p className="sr-only" aria-live="polite">
              {workSteps[Math.min(step, workSteps.length - 1)]}
            </p>
            <button type="button" className="btn ghost" onClick={cancel}>
              Cancel
            </button>
          </div>
        )}

        {phase === "report" && result && <ReportView data={result} onEdit={() => setPhase("paste")} />}
      </main>

      <footer className="wrap site-foot">
        A prototype for small NGO teams. The AI writes the words; the app does the maths and checks that every number is in
        your data.
      </footer>

      {phase === "paste" && (
        <div className="go-bar">
          <div className="wrap go-bar-in">
            <div className="go-text">
              <p className="go-ready" data-warn={tooLong}>
                {readyText}
              </p>
              <p className="go-privacy">{PRIVACY}</p>
            </div>
            <button type="button" className="btn primary big" disabled={!ready} onClick={makeReport}>
              Make the report
              <Icon name="arrow" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
