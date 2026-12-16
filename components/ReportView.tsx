"use client";

import { useState } from "react";
import type { Claim, ReportResponse, Source } from "@/lib/types";
import { Icon, type IconName } from "./Icons";

const KIND_ICON: Record<Source["kind"], IconName> = { message: "chat", row: "row", calc: "calc", gap: "row" };

/** Short text for the tag next to a line: "WhatsApp 4 Mar", "Row 20", "Total sessions held". */
const tagLabel = (s: Source) => {
  if (s.kind === "message") {
    const [a, b] = s.label.split(" · ");
    return a === "WhatsApp" && b ? `WhatsApp ${b}` : a;
  }
  if (s.kind === "row") return s.label.replace("Spreadsheet row", "Row");
  if (s.kind === "calc") {
    const m = s.label.split(" · ").pop() ?? "";
    return m.includes(" as a share of ") ? `% ${m.split(" as a share of ")[0]}` : `Total ${m}`;
  }
  return "Sheet gap";
};

const slipHead = (s: Source) =>
  s.kind === "calc"
    ? "Worked out by the app from your spreadsheet, not by AI"
    : s.kind === "gap"
      ? "Found by the app in your spreadsheet, not by AI"
      : s.label;

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const andList = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

const SCORE_RING = "M66 7c30-1 54 12 54 31 0 20-25 35-57 35C31 73 8 59 9 39 10 21 33 6 71 8";

export default function ReportView({ data, onEdit }: { data: ReportResponse; onEdit: () => void }) {
  const { report: r, sources, counts } = data;
  const [open, setOpen] = useState<string | null>(null);
  const [copy, setCopy] = useState<"idle" | "done" | "failed">("idle");

  const checked = counts.numbersChecked;
  const flagged = counts.numbersFlagged;
  const total = checked + flagged;
  const scoreLabel = `${checked} of ${total} lines with numbers were found in your data`;

  // ---- render helpers (plain functions, so each line keeps its own state-free markup)

  const tags = (id: string, refs: string[]) => {
    const known = refs.filter((ref) => sources[ref]);
    if (!known.length) return null;
    return (
      <span className="tags">
        {known.map((ref) => {
          const key = `${id}:${ref}`;
          const s = sources[ref];
          return (
            <button
              key={ref}
              type="button"
              className="tag"
              aria-expanded={open === key}
              title="See where this comes from"
              onClick={() => setOpen(open === key ? null : key)}
            >
              <Icon name={KIND_ICON[s.kind]} />
              {tagLabel(s)}
            </button>
          );
        })}
      </span>
    );
  };

  const slip = (id: string, refs: string[]) => {
    const ref = refs.find((x) => open === `${id}:${x}` && sources[x]);
    if (!ref) return null;
    const s = sources[ref];
    return (
      <span className="slip">
        <span className="slip-head">{slipHead(s)}</span>
        <span className="slip-text">{s.text}</span>
      </span>
    );
  };

  // Teacher's marks in the margin: a blue tick when every number was found, a red "?" when not.
  const marginMark = (c: Claim) =>
    c.status === "checked" ? (
      <>
        <Icon name="tick" className="mm tick" />
        <span className="sr-only">Numbers found in your data. </span>
      </>
    ) : c.status === "unchecked" ? (
      <>
        <span className="mm qm" aria-hidden="true">
          ?
        </span>
        <span className="sr-only">Needs checking. </span>
      </>
    ) : null;

  const flagNote = (c: Claim) =>
    c.status === "unchecked" ? (
      <span className="flag-note">
        {c.refs.length
          ? `Please check: we couldn’t find ${andList(c.badNumbers ?? [])} in the data this line points to. Fix or remove it before you share.`
          : `Please check: this line has a number (${andList(c.badNumbers ?? [])}) but does not point to any of your data. Fix or remove it before you share.`}
      </span>
    ) : null;

  const line = (c: Claim, id: string, highlight = false) => (
    <li key={id} className="claim" data-status={c.status}>
      {marginMark(c)}
      <span className="claim-text">{highlight ? <mark>{c.text}</mark> : c.text}</span>
      {tags(id, c.refs)}
      {flagNote(c)}
      {slip(id, c.refs)}
    </li>
  );

  const section = (title: string, items: Claim[], key: string, highlight = false) =>
    items.length ? (
      <section className="sec">
        <h3>{title}</h3>
        <ul className="lines">{items.map((c, i) => line(c, `${key}${i}`, highlight))}</ul>
      </section>
    ) : null;

  const score = (cls: string) =>
    total > 0 ? (
      <div className={`score ${cls}`} role="img" aria-label={scoreLabel}>
        <span className="score-ring">
          <svg viewBox="0 0 128 80" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <path d={SCORE_RING} />
          </svg>
          <span className="score-num">
            {checked}/{total}
          </span>
        </span>
        {cls === "desk" && <span className="score-label">numbers found</span>}
      </div>
    ) : null;

  // ---- sharing

  function whatsappText() {
    const flag = (c: Claim) => (c.status === "unchecked" ? " (to check)" : "");
    const list = (t: string, xs: Claim[]) => (xs.length ? [`*${t}*`, ...xs.map((c) => `• ${c.text}${flag(c)}`), ""] : []);
    return [
      `*${r.title}*`,
      ...(r.period ? [`_${r.period}_`] : []),
      "",
      ...(r.headline.text ? [r.headline.text + flag(r.headline), ""] : []),
      ...list("What we did", r.did),
      ...list("Who we reached", r.reached),
      ...list("What changed", r.changed),
      ...(r.stories.length
        ? ["*Voices from the field*", ...r.stories.map((s) => `• “${s.quote}” (${s.who}${s.exact ? "" : ", reworded"})`), ""]
        : []),
      ...list("What we don't know yet", r.missing),
      ...(r.questions.length ? ["*Questions for the team*", ...r.questions.map((q) => `• ${q.question}`), ""] : []),
      flagged
        ? "_Written with AI from our own updates. Numbers come from our data, except in lines marked (to check)._"
        : "_Written with AI from our own updates. Every number comes from our data._",
    ].join("\n");
  }

  async function copyForWhatsApp() {
    try {
      await navigator.clipboard.writeText(whatsappText());
      setCopy("done");
    } catch {
      setCopy("failed");
    }
    setTimeout(() => setCopy("idle"), 4000);
  }

  const copyLabel = copy === "done" ? "Copied" : "Copy for WhatsApp";

  return (
    <div className="report">
      {data.notice && <p className="banner hl notice">{data.notice}</p>}

      <div className="mobile-summary">
        {score("small")}
        <p>
          {total === 0 ? (
            "This report has no numbers to check."
          ) : (
            <>
              <strong>
                {checked} of {total}
              </strong>{" "}
              lines with numbers were found in your data.{" "}
              {flagged > 0 && (
                <strong className="pen-text">
                  {plural(flagged, "line")} {flagged === 1 ? "needs" : "need"} checking.
                </strong>
              )}
            </>
          )}
        </p>
      </div>

      <div className="report-layout">
        <article className="page" aria-labelledby="report-title">
          <header className="page-head">
            <div className="page-title">
              <p className="kicker">{r.period || "Programme update"}</p>
              <h2 id="report-title">{r.title}</h2>
            </div>
            {score("desk")}
          </header>

          {r.headline.text && (
            <p className="claim lead" data-status={r.headline.status}>
              {marginMark(r.headline)}
              <span className="claim-text">{r.headline.text}</span>
              {tags("h", r.headline.refs)}
              {flagNote(r.headline)}
              {slip("h", r.headline.refs)}
            </p>
          )}

          {section("What we did", r.did, "d")}
          {section("Who we reached", r.reached, "r")}
          {section("What changed", r.changed, "c")}

          {r.stories.length > 0 && (
            <section className="sec">
              <h3>Voices from the field</h3>
              <ul className="lines voices">
                {r.stories.map((s, i) => (
                  <li key={i}>
                    <figure className="voice">
                      <blockquote>“{s.quote}”</blockquote>
                      <figcaption>
                        <span>
                          {s.who}
                          {!s.exact && " · reworded, not their exact words"}
                        </span>
                        {tags(`s${i}`, [s.ref])}
                      </figcaption>
                    </figure>
                    {slip(`s${i}`, [s.ref])}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {section("What we don’t know yet", r.missing, "m", true)}

          {r.questions.length > 0 && (
            <section className="sec">
              <h3>Questions worth asking</h3>
              <ol className="lines questions">
                {r.questions.map((q, i) => (
                  <li key={i} className="claim">
                    <span className="qn" aria-hidden="true">
                      Q{i + 1}
                    </span>
                    <strong className="q-text">{q.question}</strong>
                    <span className="why">
                      {q.why}
                      {tags(`q${i}`, q.refs)}
                    </span>
                    {slip(`q${i}`, q.refs)}
                  </li>
                ))}
              </ol>
            </section>
          )}

          <p className="page-foot">
            {data.mode === "saved" ? "A saved example, written earlier with AI" : `Written with AI${data.provider ? ` (${data.provider})` : ""}`}{" "}
            from {plural(counts.messages, "message")} and {plural(counts.rows, "spreadsheet row")}. Totals and percentages were
            worked out by the app, not by AI.
          </p>
        </article>

        <aside className="share" aria-labelledby="share-title">
          <h2 id="share-title">Before you share</h2>
          <ul className="share-list">
            <li>
              <Icon name="tick" className="ok" />
              <span>
                <strong>{plural(checked, "line")}</strong> with numbers found in your data
              </span>
            </li>
            <li>
              <span className="qm" aria-hidden="true">
                ?
              </span>
              <span>
                <strong>{plural(flagged, "line")}</strong> {flagged === 1 ? "needs" : "need"} checking
              </span>
            </li>
            <li>
              <span className="hl-swatch" aria-hidden="true" />
              <span>
                <strong>{plural(r.missing.length, "thing")}</strong> we don’t know yet
              </span>
            </li>
          </ul>
          <div className="share-actions">
            <button type="button" className="btn primary wide desk-only" onClick={copyForWhatsApp}>
              <Icon name={copy === "done" ? "tick" : "copy"} />
              {copyLabel}
            </button>
            <button type="button" className="btn secondary wide desk-only" onClick={() => window.print()}>
              <Icon name="download" />
              Save as PDF
            </button>
            <button type="button" className="btn ghost wide" onClick={onEdit}>
              <Icon name="pencil" />
              Change my data
            </button>
          </div>
          <p className="share-hint">
            A tick means a line’s numbers are in your data. Tap its tag to check the sentence says the same thing. “Save as
            PDF” opens your print window: choose “Save as PDF” there.
          </p>
        </aside>
      </div>

      <div className="mobile-bar">
        <button type="button" className="btn primary" onClick={copyForWhatsApp}>
          <Icon name={copy === "done" ? "tick" : "copy"} />
          {copyLabel}
        </button>
        <button type="button" className="btn secondary" aria-label="Save as PDF" onClick={() => window.print()}>
          <Icon name="download" />
          PDF
        </button>
      </div>

      <p className="toast" role="status" data-kind={copy}>
        {copy === "done"
          ? "Copied. Now paste it in your WhatsApp group."
          : copy === "failed"
            ? "Your browser did not allow copying. Select the report text and copy it yourself."
            : ""}
      </p>
    </div>
  );
}
