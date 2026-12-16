"use client";

import { useEffect, useRef, useState } from "react";
import DisplayMenu from "@/components/DisplayMenu";
import { Icon } from "@/components/Icons";
import ReportView from "@/components/ReportView";
import SheetPreview from "@/components/SheetPreview";
import { MAX_CHARS } from "@/lib/build";
import { chatFromZip, readWorkbook, type Workbook } from "@/lib/files";
import { setLang, useLang } from "@/lib/i18n";
import { summariseNotes } from "@/lib/notes";
import { SAMPLE_NOTES, SAMPLE_SHEET } from "@/lib/sample";
import { describeSheet, parseSheet } from "@/lib/sheet";
import type { ReportResponse } from "@/lib/types";

type Phase = "paste" | "working" | "report";
type Inputs = { notes: string; sheet: string; org: string; period: string };

// sessionStorage, not localStorage: what was added stays in this tab and is gone when it is closed,
// which matters on a shared office computer.
const KEY = "fnr-inputs";
const SAMPLE: Inputs = { notes: SAMPLE_NOTES, sheet: SAMPLE_SHEET, org: "", period: "" };
const EMPTY: Inputs = { notes: "", sheet: "", org: "", period: "" };
const same = (a: string, b: string) => a.replace(/\s+/g, " ").trim() === b.replace(/\s+/g, " ").trim();

export default function Home() {
  const { lang, t } = useLang();
  const [inputs, setInputsState] = useState<Inputs>(SAMPLE);
  const { notes, sheet, org, period } = inputs;
  const [phase, setPhase] = useState<Phase>("paste");
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ReportResponse | null>(null);

  // where each box's text came from, and what went wrong reading a file
  const [notesFile, setNotesFile] = useState("");
  const [sheetFile, setSheetFile] = useState("");
  const [notesError, setNotesError] = useState("");
  const [sheetError, setSheetError] = useState("");
  const [showNotes, setShowNotes] = useState(false);
  const [showSheet, setShowSheet] = useState(false);
  const [book, setBook] = useState<{ wb: Workbook; pick: string } | null>(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const [link, setLink] = useState("");
  const [linkBusy, setLinkBusy] = useState(false);
  const [drag, setDrag] = useState<"" | "notes" | "sheet">("");

  const h1 = useRef<HTMLHeadingElement>(null);
  const chatInput = useRef<HTMLInputElement>(null);
  const excelInput = useRef<HTMLInputElement>(null);
  const request = useRef<AbortController | null>(null);
  const shownPhase = useRef(phase);

  // Bring back what was added if the page is reloaded.
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(KEY);
      if (!saved) return;
      const v = JSON.parse(saved) as Partial<Record<keyof Inputs, unknown>>;
      const s = (x: unknown) => (typeof x === "string" ? x : "");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore after hydration
      setInputsState({ notes: s(v.notes), sheet: s(v.sheet), org: s(v.org), period: s(v.period) });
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

  function setInputs(next: Partial<Inputs>) {
    const all = { ...inputs, ...next };
    setInputsState(all);
    setError("");
    if ("notes" in next) setNotesError("");
    if ("sheet" in next) setSheetError("");
    try {
      sessionStorage.setItem(KEY, JSON.stringify(all));
    } catch {
      // Storage blocked: the boxes still work, they just won't survive a reload.
    }
  }

  function fillWith(v: Inputs) {
    setInputs(v);
    setNotesFile("");
    setSheetFile("");
    setBook(null);
    setShowNotes(false);
    setShowSheet(false);
  }

  // ---- reading files

  async function loadChat(f: File) {
    try {
      const text = /\.zip$/i.test(f.name) ? chatFromZip(new Uint8Array(await f.arrayBuffer())) : (await f.text()).replace(/^﻿/, "");
      if (!text?.trim()) throw new Error("empty");
      setInputs({ notes: text });
      setNotesFile(f.name);
    } catch {
      setNotesError(t.fileNotChat);
    }
  }

  async function loadExcel(f: File) {
    try {
      if (/\.(csv|tsv|txt)$/i.test(f.name)) {
        setBook(null);
        setInputs({ sheet: (await f.text()).replace(/^﻿/, "") });
        setSheetFile(f.name);
        return;
      }
      const wb = await readWorkbook(await f.arrayBuffer());
      // Start with the first sheet that looks like a table: a header row and at least one row under it.
      const pick = wb.names.find((n) => parseSheet(wb.csv(n)).rows.length) ?? wb.names[0];
      if (!pick) {
        setSheetError(t.fileEmpty);
        return;
      }
      setBook({ wb, pick });
      setInputs({ sheet: wb.csv(pick) });
      setSheetFile(f.name);
    } catch {
      setSheetError(t.fileNotExcel);
    }
  }

  function pickSheet(name: string) {
    if (!book) return;
    setBook({ ...book, pick: name });
    setInputs({ sheet: book.wb.csv(name) });
  }

  async function getLinkedSheet() {
    setLinkBusy(true);
    setSheetError("");
    try {
      const res = await fetch("/api/sheet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ link }),
      });
      const body = (await res.json()) as { csv?: string; error?: string };
      if (!res.ok || !body.csv) throw new Error(t.linkErrors[res.status] ?? body.error ?? t.linkErrors[502]);
      setBook(null);
      setInputs({ sheet: body.csv });
      setSheetFile("Google Sheet");
      setLinkOpen(false);
    } catch (e) {
      setSheetError(e instanceof Error && e.message !== "Failed to fetch" ? e.message : t.offline);
    } finally {
      setLinkBusy(false);
    }
  }

  const dropProps = (box: "notes" | "sheet") => ({
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault();
      setDrag(box);
    },
    onDragLeave: () => setDrag(""),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      setDrag("");
      const f = e.dataTransfer.files[0];
      if (f) void (box === "notes" ? loadChat(f) : loadExcel(f));
    },
    "data-drag": drag === box || undefined,
  });

  // ---- what we read, said back in plain words

  const notesInfo = notes.trim() ? summariseNotes(notes) : null;
  const parsed = sheet.trim() ? parseSheet(sheet) : null;
  const sheetInfo = parsed?.rows.length ? describeSheet(parsed) : null;
  const msgCount = notesInfo?.count ?? 0;
  const rowCount = sheetInfo?.rows ?? 0;
  const tooLong = notes.length > MAX_CHARS || sheet.length > MAX_CHARS;
  const ready = msgCount + rowCount > 0 && !tooLong;
  const isSample = same(notes, SAMPLE_NOTES) && same(sheet, SAMPLE_SHEET);
  const isEmpty = !notes.trim() && !sheet.trim();
  const periods = sheetInfo?.periods ?? [];

  const notesStatus = !notesInfo
    ? null
    : (notesInfo.kind === "chat"
        ? t.readChat(notesInfo.count, notesInfo.people, notesInfo.from, notesInfo.to)
        : t.readNotes(notesInfo.count)) + (notesFile ? t.fromFile(notesFile) : "");
  const sheetStatus = sheetInfo
    ? t.readSheet(sheetInfo.rows, sheetInfo.cols, periods) + (sheetFile ? t.fromFile(book ? `${sheetFile} › ${book.pick}` : sheetFile) : "")
    : null;

  const readyText = tooLong ? t.tooLong : ready ? t.ready(msgCount, rowCount) : t.notReady;
  const workSteps = [t.stepRead(msgCount, rowCount), ...(rowCount ? [t.stepMaths] : []), t.stepWrite, t.stepCheck];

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
        body: JSON.stringify({ notes, sheet, org, period, lang }),
        signal: ctrl.signal,
      });
      const body = await res.json();
      if (!res.ok) {
        const notSetUp = typeof body.error === "string" && body.error.includes("not set up");
        throw new Error(notSetUp ? t.notSetUp : (t.reportErrors[res.status] ?? body.error ?? t.reportErrors[503]));
      }
      clearInterval(timer);
      setStep(workSteps.length);
      await new Promise((r) => setTimeout(r, 600));
      if (ctrl.signal.aborted) return;
      setResult(body as ReportResponse);
      setPhase("report");
    } catch (e) {
      clearInterval(timer);
      if (ctrl.signal.aborted) return;
      setError(e instanceof Error && e.message !== "Failed to fetch" ? e.message : t.offline);
      setPhase("paste");
    }
  }

  function cancel() {
    request.current?.abort();
    setPhase("paste");
  }

  const other = lang === "en" ? "hi" : "en";

  return (
    <div className="app">
      <header className="topbar">
        <div className="wrap topbar-in">
          <span className="brand">{t.appName}</span>
          <span className="top-actions">
            <button type="button" className="btn quiet lang-btn" lang={other} aria-label={t.switchToLabel} onClick={() => setLang(other)}>
              {t.switchTo}
            </button>
            <DisplayMenu />
          </span>
        </div>
      </header>

      <main className="wrap main">
        {phase === "report" ? (
          <h1 ref={h1} tabIndex={-1} className="sr-only">
            {t.reportReady}
          </h1>
        ) : (
          <section className="intro">
            <h1 ref={h1} tabIndex={-1}>
              {phase === "paste" ? t.title : t.workingTitle}
            </h1>
            <p className="lede">{phase === "paste" ? t.lede : t.workingLede}</p>
          </section>
        )}

        {phase === "paste" && (
          <>
            {error && (
              <div className="alert" role="alert">
                <p>
                  <strong>{t.errorTitle}</strong> {error}
                </p>
                {!isSample && (
                  <button type="button" className="btn outline small" onClick={() => fillWith(SAMPLE)}>
                    {t.tryExample}
                  </button>
                )}
              </div>
            )}

            {(isSample || isEmpty) && (
              <div className="example">
                <p>{isSample ? t.exampleOn : t.exampleOff}</p>
                <span className="example-actions">
                  {isSample ? (
                    <button type="button" className="btn outline small" onClick={() => fillWith(EMPTY)}>
                      {t.clearAll}
                    </button>
                  ) : (
                    <button type="button" className="btn outline small" onClick={() => fillWith(SAMPLE)}>
                      {t.useExample}
                    </button>
                  )}
                  <a className="link" href="/sample/example-files.zip" download>
                    {t.downloadExample}
                  </a>
                </span>
              </div>
            )}

            <section className="card about" aria-labelledby="about-title">
              <h2 id="about-title" className="card-title">
                {t.aboutTitle}
              </h2>
              <div className="fields">
                <label className="field">
                  <span className="field-label">{t.orgLabel}</span>
                  <input
                    type="text"
                    value={org}
                    maxLength={100}
                    placeholder={t.orgPlaceholder}
                    onChange={(e) => setInputs({ org: e.target.value })}
                  />
                  <span className="field-hint">{t.orgHint}</span>
                </label>
                <label className="field">
                  <span className="field-label">{t.periodLabel}</span>
                  <input
                    type="text"
                    value={period}
                    maxLength={60}
                    placeholder={periods.length ? (periods.length > 1 ? `${periods[0]} – ${periods[periods.length - 1]}` : periods[0]) : t.periodPlaceholder}
                    onChange={(e) => setInputs({ period: e.target.value })}
                  />
                  <span className="field-hint">{t.periodHint}</span>
                </label>
              </div>
            </section>

            <div className="cards">
              <section className="card drop" aria-labelledby="updates-title" {...dropProps("notes")}>
                <h2 id="updates-title" className="card-title">
                  <span className="step-num">1</span>
                  {t.updatesTitle}
                </h2>
                <p className="hint">{t.updatesHint}</p>
                <div className="actions">
                  <button type="button" className="btn secondary" onClick={() => chatInput.current?.click()}>
                    <Icon name="file" />
                    {t.chooseChat}
                  </button>
                  <input
                    ref={chatInput}
                    type="file"
                    accept=".txt,.zip,text/plain,application/zip"
                    hidden
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (f) void loadChat(f);
                    }}
                  />
                </div>
                <details className="help">
                  <summary>{t.howExport}</summary>
                  <ul>
                    <li>{t.exportAndroid}</li>
                    <li>{t.exportIphone}</li>
                  </ul>
                </details>

                <Status ok={notesStatus} empty={t.nothingYet} />
                {notesError && (
                  <p className="note-error" role="alert">
                    {notesError}
                  </p>
                )}

                <div className="text-toggle">
                  <button type="button" className="link" aria-expanded={showNotes} onClick={() => setShowNotes(!showNotes)}>
                    {showNotes ? t.hideText : notes.trim() ? t.showText : t.pasteInstead}
                  </button>
                  {notes && !isSample && (
                    <button type="button" className="link quiet" onClick={() => (setInputs({ notes: "" }), setNotesFile(""))}>
                      {t.clear}
                    </button>
                  )}
                </div>
                {showNotes && (
                  <textarea
                    className="box notes"
                    aria-label={t.updatesTitle}
                    value={notes}
                    spellCheck={false}
                    placeholder={"[06/01/26, 6:40 pm] Rahul: Yerawada first session done. 18 bachche aaye…"}
                    onChange={(e) => (setInputs({ notes: e.target.value }), setNotesFile(""))}
                  />
                )}
              </section>

              <section className="card drop" aria-labelledby="numbers-title" {...dropProps("sheet")}>
                <h2 id="numbers-title" className="card-title">
                  <span className="step-num">2</span>
                  {t.numbersTitle}
                </h2>
                <p className="hint">{t.numbersHint}</p>
                <div className="actions">
                  <button type="button" className="btn secondary" onClick={() => excelInput.current?.click()}>
                    <Icon name="file" />
                    {t.chooseExcel}
                  </button>
                  <input
                    ref={excelInput}
                    type="file"
                    accept=".xlsx,.xls,.ods,.csv,.tsv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
                    hidden
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (f) void loadExcel(f);
                    }}
                  />
                  <button type="button" className="btn secondary" aria-expanded={linkOpen} onClick={() => setLinkOpen(!linkOpen)}>
                    <Icon name="link" />
                    {t.useLink}
                  </button>
                </div>

                {linkOpen && (
                  <form
                    className="link-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (link.trim() && !linkBusy) void getLinkedSheet();
                    }}
                  >
                    <label className="field">
                      <span className="field-label">{t.linkLabel}</span>
                      <input
                        type="url"
                        inputMode="url"
                        value={link}
                        placeholder="https://docs.google.com/spreadsheets/d/…"
                        onChange={(e) => setLink(e.target.value)}
                      />
                      <span className="field-hint">{t.linkHint}</span>
                    </label>
                    <button type="submit" className="btn primary small" disabled={!link.trim() || linkBusy}>
                      {linkBusy ? t.gettingSheet : t.getSheet}
                    </button>
                  </form>
                )}

                {book && book.wb.names.length > 1 && (
                  <label className="field inline">
                    <span className="field-label">{t.whichSheet}</span>
                    <select value={book.pick} onChange={(e) => pickSheet(e.target.value)}>
                      {book.wb.names.map((n) => (
                        <option key={n}>{n}</option>
                      ))}
                    </select>
                  </label>
                )}

                <Status ok={sheetStatus} empty={parsed && !sheetInfo ? t.sheetNeedsHeader : t.nothingYet} warn={!!parsed && !sheetInfo} />
                {sheetError && (
                  <p className="note-error" role="alert">
                    {sheetError}
                  </p>
                )}
                {parsed && sheetInfo && <SheetPreview sheet={parsed} info={sheetInfo} />}

                <div className="text-toggle">
                  <button type="button" className="link" aria-expanded={showSheet} onClick={() => setShowSheet(!showSheet)}>
                    {showSheet ? t.hideText : sheet.trim() ? t.showText : t.pasteCells}
                  </button>
                  {sheet && !isSample && (
                    <button type="button" className="link quiet" onClick={() => (setInputs({ sheet: "" }), setSheetFile(""), setBook(null))}>
                      {t.clear}
                    </button>
                  )}
                </div>
                {showSheet && (
                  <textarea
                    className="box table-text"
                    aria-label={t.numbersTitle}
                    value={sheet}
                    spellCheck={false}
                    wrap="off"
                    placeholder={"month, centre, sessions_held, children_enrolled…"}
                    onChange={(e) => (setInputs({ sheet: e.target.value }), setSheetFile(""), setBook(null))}
                  />
                )}
              </section>
            </div>
            {/* On phones the privacy note sits here instead of in the action bar, so the bar stays small. */}
            <p className="privacy-inline">{t.privacy}</p>
          </>
        )}

        {phase === "working" && (
          <div className="card working">
            <ol className="checklist">
              {workSteps.map((s, i) => {
                const state = i < step ? "done" : i === step ? "now" : "todo";
                return (
                  <li key={s} data-state={state}>
                    <span className="check" aria-hidden="true">
                      {state === "done" ? <Icon name="tick" className="icon ok" /> : <span className={state === "now" ? "spinner" : "todo"} />}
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
              {t.cancel}
            </button>
          </div>
        )}

        {phase === "report" && result && <ReportView data={result} onEdit={() => setPhase("paste")} />}
      </main>

      <footer className="wrap site-foot">{t.footer}</footer>

      {phase === "paste" && (
        <div className="go-bar">
          <div className="wrap go-bar-in">
            <div className="go-text">
              <p className="go-ready" data-warn={tooLong}>
                {readyText}
              </p>
              <p className="go-privacy">{t.privacy}</p>
            </div>
            <button type="button" className="btn primary big" disabled={!ready} onClick={makeReport}>
              {t.make}
              <Icon name="arrow" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Status({ ok, empty, warn = false }: { ok: string | null; empty: string; warn?: boolean }) {
  return (
    <p className="status" data-ok={!!ok} data-warn={warn} aria-live="polite">
      {ok ? (
        <>
          <Icon name="tick" className="icon ok" />
          {ok}
        </>
      ) : (
        empty
      )}
    </p>
  );
}
