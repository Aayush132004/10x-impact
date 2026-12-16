"use client";

import { useState } from "react";
import { REPORT_STRINGS, useLang, type ReportStrings } from "@/lib/i18n";
import type { Claim, ReportResponse, Source } from "@/lib/types";
import { Icon } from "./Icons";

const fmt = (v: number) => (Number.isInteger(v) ? v.toLocaleString("en-IN") : v.toFixed(1));

/** Why a line is marked "Check", in plain words. */
function checkText(c: Claim, R: ReportStrings) {
  const parts: string[] = [];
  if (c.badNumbers?.length) parts.push(c.refs.length ? R.checkMissing(c.badNumbers) : R.checkNoSource(c.badNumbers));
  if (c.reason === "mixed-base") parts.push(R.checkMixed);
  return parts.join(" ");
}

export default function ReportView({ data, onEdit }: { data: ReportResponse; onEdit: () => void }) {
  const { lang: uiLang, t } = useLang();
  const { report: r, sources, counts } = data;
  const lang = data.lang ?? "en";
  const R = REPORT_STRINGS[lang];
  const [open, setOpen] = useState<string | null>(null);
  const [copy, setCopy] = useState<"idle" | "done" | "failed">("idle");
  const [showSources, setShowSources] = useState(false);

  const flagged = counts.numbersFlagged;
  const codeGaps = new Set(Object.values(sources).filter((s) => s.kind === "gap").map((s) => s.id));

  // ---- footnotes: every source the report points to gets a number, in reading order.
  // A gap found by code is shown word for word in "What we don't know yet", so it needs no footnote.
  const order: string[] = [];
  const cite = (refs: string[]) => refs.forEach((x) => sources[x] && !codeGaps.has(x) && !order.includes(x) && order.push(x));
  [r.headline, ...r.did, ...r.reached, ...r.changed].forEach((c) => cite(c.refs));
  r.stories.forEach((s) => cite([s.ref]));
  r.missing.forEach((c) => cite(c.refs));
  r.questions.forEach((q) => cite(q.refs));

  // ---- key figures: totals the report talks about, worked out by code (never the AI's own numbers)
  const figures = order
    .map((id) => sources[id])
    .filter((s): s is Source & { figure: NonNullable<Source["figure"]> } => !!s.figure && !s.figure.average && !!s.totals?.length)
    .slice(0, 3);

  const notes = (key: string, refs: string[]) => {
    const known = refs.filter((x) => order.includes(x));
    if (!known.length) return null;
    return (
      <span className="fn-group">
        {known.map((x) => {
          const k = `${key}:${x}`;
          return (
            <button
              key={x}
              type="button"
              className="fn"
              aria-expanded={open === k}
              aria-label={`${R.sources} ${order.indexOf(x) + 1}`}
              onClick={() => setOpen(open === k ? null : k)}
            >
              {order.indexOf(x) + 1}
            </button>
          );
        })}
      </span>
    );
  };

  const slip = (key: string, refs: string[]) => {
    const x = refs.find((y) => open === `${key}:${y}` && sources[y]);
    if (!x) return null;
    const s = sources[x];
    return (
      <span className="slip">
        <span className="slip-head">
          {order.indexOf(x) + 1}. {s.kind === "calc" ? R.calcHead : s.kind === "gap" ? R.gapHead : s.label}
        </span>
        <span className="slip-text">{s.text}</span>
      </span>
    );
  };

  const line = (c: Claim, key: string, Tag: "li" | "p" = "li", cls = "") => (
    <Tag key={key} className={`claim ${cls}`} data-check={c.status === "unchecked" || undefined}>
      {c.status === "unchecked" && <span className="check-mark">{R.check}</span>}
      <span className="claim-text">{c.text}</span>
      {notes(key, c.refs)}
      {c.status === "unchecked" && <span className="check-note">{checkText(c, R)}</span>}
      {slip(key, c.refs)}
    </Tag>
  );

  const section = (title: string, items: Claim[], key: string) =>
    items.length ? (
      <section className="sec">
        <h3>{title}</h3>
        <ul className="lines">{items.map((c, i) => line(c, `${key}${i}`))}</ul>
      </section>
    ) : null;

  // ---- sharing

  function whatsappText() {
    const mark = (c: Claim) => (c.status === "unchecked" ? ` (${R.check.toLowerCase()})` : "");
    const list = (title: string, xs: Claim[]) => (xs.length ? [`*${title}*`, ...xs.map((c) => `• ${c.text}${mark(c)}`), ""] : []);
    return [
      `*${r.title}*`,
      ...(r.period ? [`_${r.period}_`] : []),
      "",
      ...(r.headline.text ? [r.headline.text + mark(r.headline), ""] : []),
      ...list(R.did, r.did),
      ...list(R.reached, r.reached),
      ...list(R.changed, r.changed),
      ...(r.stories.length ? [`*${R.voices}*`, ...r.stories.map((s) => `• “${s.quote}” (${s.who}${s.exact ? "" : `, ${R.reworded}`})`), ""] : []),
      ...list(R.gaps, r.missing),
      ...(r.questions.length ? [`*${R.questions}*`, ...r.questions.map((q) => `• ${q.question}`), ""] : []),
      R.whatsappFoot(flagged > 0),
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

  const today = new Date().toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="report">
      <div className="toolbar">
        <button type="button" className="btn ghost" onClick={onEdit}>
          <Icon name="back" />
          {t.back}
        </button>
        <span className="toolbar-share">
          <button type="button" className="btn primary" onClick={copyForWhatsApp}>
            <Icon name={copy === "done" ? "tick" : "copy"} />
            {copy === "done" ? t.copied : t.copy}
          </button>
          <button type="button" className="btn secondary" onClick={() => window.print()} title={t.pdfHint}>
            <Icon name="download" />
            {t.pdf}
          </button>
        </span>
      </div>

      {data.notice && <p className="notice">{data.notice}</p>}
      {flagged > 0 && <p className="to-check">{t.toCheck(flagged)}</p>}

      <article className="page" lang={lang} aria-labelledby="report-title">
        <header className="letterhead">
          <div>
            <h2 id="report-title">{r.title}</h2>
            {r.period && <p className="period">{r.period}</p>}
          </div>
          <p className="prepared">{R.prepared(today)}</p>
        </header>

        {r.headline.text && line(r.headline, "h", "p", "lead")}

        {figures.length > 0 && (
          <section className="figures" aria-label={R.keyFigures}>
            {figures.map((s) => {
              const f = s.figure;
              const last = s.totals![s.totals!.length - 1];
              const like = f.like;
              return (
                <div key={s.id} className="figure">
                  <span className="fig-num">{fmt(like ? like.b : last.value)}</span>
                  <span className="fig-name">
                    {f.name}
                    {notes(`f${s.id}`, [s.id])}
                  </span>
                  <span className="fig-sub">
                    {like ? (
                      <>
                        {like.change !== null && (
                          <strong>
                            {like.change >= 0 ? "+" : ""}
                            {like.change.toFixed(1)}%{" "}
                          </strong>
                        )}
                        {R.inPlaces(like.places, f.place, like.from, like.to)}
                      </>
                    ) : (
                      R.totalIn(last.period, last.reported, f.of, f.place)
                    )}
                  </span>
                  {slip(`f${s.id}`, [s.id])}
                </div>
              );
            })}
          </section>
        )}

        {section(R.did, r.did, "d")}
        {section(R.reached, r.reached, "r")}
        {section(R.changed, r.changed, "c")}

        {r.stories.length > 0 && (
          <section className="sec">
            <h3>{R.voices}</h3>
            {r.stories.map((s, i) => (
              <figure key={i} className="voice">
                <blockquote>“{s.quote}”</blockquote>
                <figcaption>
                  {s.who}
                  {!s.exact && ` · ${R.reworded}`}
                  {notes(`s${i}`, [s.ref])}
                </figcaption>
                {slip(`s${i}`, [s.ref])}
              </figure>
            ))}
          </section>
        )}

        {r.missing.length > 0 && (
          <section className="sec gaps">
            <h3>{R.gaps}</h3>
            <p className="gaps-note">{R.gapsNote}</p>
            <ul className="lines">{r.missing.map((c, i) => line(c, `m${i}`))}</ul>
          </section>
        )}

        {r.questions.length > 0 && (
          <section className="sec">
            <h3>{R.questions}</h3>
            <ol className="lines questions">
              {r.questions.map((q, i) => (
                <li key={i} className="claim">
                  <strong className="q-text">{q.question}</strong>
                  <span className="why">
                    {q.why}
                    {notes(`q${i}`, q.refs)}
                  </span>
                  {slip(`q${i}`, q.refs)}
                </li>
              ))}
            </ol>
          </section>
        )}

        {order.length > 0 && (
          // Folded on screen (each number already opens its own source); always printed in full.
          <section className="sec sources" data-open={showSources || undefined}>
            <h3>
              <button type="button" className="sources-toggle" aria-expanded={showSources} onClick={() => setShowSources(!showSources)}>
                {R.sources} ({order.length})
              </button>
            </h3>
            <ol>
              {order.map((x) => {
                const s = sources[x];
                return (
                  <li key={x}>
                    <span className="src-label">{s.kind === "calc" ? R.calcHead : s.label}</span>
                    <span className="src-text">{s.text}</span>
                  </li>
                );
              })}
            </ol>
          </section>
        )}

        <p className="page-foot">{R.madeBy(data.mode === "live", data.provider, counts.messages, counts.rows)}</p>
      </article>

      <p className="toast" role="status" data-kind={copy} lang={uiLang}>
        {copy === "done" ? t.copiedToast : copy === "failed" ? t.copyFailed : ""}
      </p>
    </div>
  );
}
