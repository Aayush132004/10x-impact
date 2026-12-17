"use client";

import { useState } from "react";
import { R, t } from "@/lib/strings";
import type { Claim, ReportResponse, Source } from "@/lib/types";
import { Icon } from "./Icons";

const fmt = (v: number) => (Number.isInteger(v) ? v.toLocaleString("en-IN") : v.toFixed(1));

/** Why a line is marked "Check", in plain words. */
function checkText(c: Claim) {
  const parts: string[] = [];
  if (c.badNumbers?.length) parts.push(c.refs.length ? R.checkMissing(c.badNumbers) : R.checkNoSource(c.badNumbers));
  if (c.reason === "mixed-base") parts.push(R.checkMixed);
  return parts.join(" ");
}

export default function ReportView({ data, onEdit }: { data: ReportResponse; onEdit: () => void }) {
  const { report: r, sources, counts } = data;
  const [open, setOpen] = useState<string | null>(null);
  const [copy, setCopy] = useState<"idle" | "done" | "failed">("idle");
  // The report reads like a normal NGO update. Where each line came from is one tap away, not on the page.
  const [showSources, setShowSources] = useState(false);

  const flagged = counts.numbersFlagged;

  // ---- sources: every source the report points to gets a number, in reading order.
  const order: string[] = [];
  const cite = (refs: string[]) => refs.forEach((x) => sources[x] && !order.includes(x) && order.push(x));
  [r.headline, ...r.did, ...r.reached, ...r.changed].forEach((c) => cite(c.refs));
  r.stories.forEach((s) => cite([s.ref]));
  [...r.challenges, ...r.next].forEach((c) => cite(c.refs));

  // ---- "at a glance": figures worked out by code (never the AI's own numbers)
  (r.key ?? []).forEach((id) => cite([id]));
  const figures = (r.key ?? [])
    .map((id) => sources[id])
    .filter((s): s is Source & { figure: NonNullable<Source["figure"]> } => !!s.figure && !s.figure.average && !!s.totals?.length)
    .slice(0, 3);

  const plain = (s: Source) => s.show ?? s.text;
  const head = (s: Source) => (s.kind === "calc" ? R.calcHead : s.kind === "gap" ? R.gapHead : s.label);

  const notes = (key: string, refs: string[]) => {
    const known = refs.filter((x) => order.includes(x));
    if (!showSources || !known.length) return null;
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
    const x = showSources ? refs.find((y) => open === `${key}:${y}` && sources[y]) : undefined;
    if (!x) return null;
    const s = sources[x];
    return (
      <span className="slip">
        <span className="slip-head">
          {order.indexOf(x) + 1}. {head(s)}
        </span>
        <span className="slip-text">{plain(s)}</span>
      </span>
    );
  };

  const line = (c: Claim, key: string, Tag: "li" | "p" = "li", cls = "") => (
    <Tag key={key} className={`claim ${cls}`} data-check={c.status === "unchecked" || undefined}>
      {c.status === "unchecked" && <span className="check-mark">{R.check}</span>}
      <span className="claim-text">{c.text}</span>
      {notes(key, c.refs)}
      {c.status === "unchecked" && <span className="check-note">{checkText(c)}</span>}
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

  // ---- sharing: a short message, the way a programme manager would post it in a group

  function whatsappText() {
    const mark = (c: Claim) => (c.status === "unchecked" ? ` (${R.check.toLowerCase()})` : "");
    const list = (title: string, xs: Claim[]) => (xs.length ? [`*${title}*`, ...xs.map((c) => `• ${c.text}${mark(c)}`), ""] : []);
    const story = r.stories[0];
    return [
      `*${r.title}*${r.period ? ` · ${r.period}` : ""}`,
      "",
      ...(r.headline.text ? [r.headline.text + mark(r.headline), ""] : []),
      ...list(R.did, [...r.did, ...r.reached, ...r.changed].slice(0, 5)),
      ...(story ? [`_“${story.quote}”_ (${story.who})`, ""] : []),
      ...list(R.challenges, r.challenges),
      ...list(R.next, r.next),
      R.whatsappFoot,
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

  const today = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="report">
      <div className="toolbar">
        <button type="button" className="btn ghost" onClick={onEdit}>
          <Icon name="back" />
          {t.back}
        </button>
        <span className="toolbar-share">
          <button
            type="button"
            className="btn ghost"
            aria-pressed={showSources}
            onClick={() => (setShowSources(!showSources), setOpen(null))}
          >
            {showSources ? t.hideSources : t.showSources}
          </button>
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
      <p className="pdf-tip">{t.pdfTip}</p>

      {data.notice && <p className="notice">{data.notice}</p>}
      {flagged > 0 && <p className="to-check">{t.toCheck(flagged)}</p>}

      <article className="page" aria-labelledby="report-title">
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
                    {like && like.change !== null ? R.sinceStart(like.change, like.from) : R.totalIn(last.period)}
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

        {section(R.challenges, r.challenges, "m")}
        {section(R.next, r.next, "n")}

        {showSources && order.length > 0 && (
          <section className="sec sources">
            <h3>{R.sources}</h3>
            <ol>
              {order.map((x) => {
                const s = sources[x];
                return (
                  <li key={x}>
                    <span className="src-label">{head(s)}</span>
                    <span className="src-text">{plain(s)}</span>
                  </li>
                );
              })}
            </ol>
          </section>
        )}

        <p className="page-foot">{R.madeBy(data.mode === "live")}</p>
      </article>

      <p className="toast" role="status" data-kind={copy}>
        {copy === "done" ? t.copiedToast : copy === "failed" ? t.copyFailed : ""}
      </p>
    </div>
  );
}
