import type { Figure, Source } from "./types";

export type Sheet = { headers: string[]; rows: string[][] };

/** Parse text pasted from Excel/Sheets (tab separated) or a CSV file. */
export function parseSheet(raw: string): Sheet {
  const lines = raw.replace(/\r/g, "").split("\n").filter((l) => l.trim());
  if (lines.length < 2) return { headers: [], rows: [] };
  const sep = lines[0].includes("\t") ? "\t" : lines[0].includes(";") && !lines[0].includes(",") ? ";" : ",";
  const split = (l: string) => splitLine(l, sep).map((c) => c.trim());
  const headers = split(lines[0]);
  const rows = lines.slice(1).map((l) => {
    const cells = split(l);
    return headers.map((_, i) => cells[i] ?? "");
  });
  return { headers, rows };
}

function splitLine(line: string, sep: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else quoted = !quoted;
    } else if (ch === sep && !quoted) {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out;
}

export const pretty = (h: string) => h.replace(/[_]+/g, " ").trim();

const num = (s: string): number | null => {
  const t = s.replace(/,/g, "").replace(/%$/, "").trim();
  if (!t || !/^-?\d+(\.\d+)?$/.test(t)) return null;
  return Number(t);
};

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
const pct = (n: number) => `${n.toFixed(1)}%`;

/** Every spreadsheet row becomes a source (S1 = spreadsheet row 2). */
export function rowSources(sheet: Sheet): Source[] {
  return sheet.rows.map((r, i) => ({
    id: `S${i + 1}`,
    kind: "row",
    label: `Spreadsheet row ${i + 2}`,
    text: sheet.headers.map((h, j) => `${pretty(h)}: ${r[j] || "(blank)"}`).join(" · "),
  }));
}

/** Which columns hold numbers, which one is the period (month…) and which one the group (centre…). */
function columns({ headers, rows }: Sheet) {
  const isNumericCol = headers.map((_, j) => {
    const vals = rows.map((r) => r[j]).filter((v) => v !== "");
    return vals.length > 0 && vals.filter((v) => num(v) !== null).length / vals.length >= 0.8;
  });
  const periodCol = headers.findIndex((h, j) => !isNumericCol[j] && /month|date|week|period|quarter|term/i.test(h));
  const groupCol = headers.findIndex((h, j) => !isNumericCol[j] && j !== periodCol);
  return { isNumericCol, periodCol, groupCol };
}

export type SheetSummary = { rows: number; cols: number; numeric: boolean[]; periods: string[]; blankCells: number };

/** What the page tells the user it read. Blank cells are counted in number columns: the report lists each one. */
export function describeSheet(sheet: Sheet): SheetSummary {
  const { isNumericCol, periodCol } = columns(sheet);
  return {
    rows: sheet.rows.length,
    cols: sheet.headers.length,
    numeric: isNumericCol,
    periods: periodCol >= 0 ? unique(sheet.rows.map((r) => r[periodCol])) : [],
    blankCells: sheet.rows.reduce((n, r) => n + r.filter((c, j) => isNumericCol[j] && c === "").length, 0),
  };
}

/**
 * Arithmetic is done here, in code, never by the language model.
 * Produces "calc" sources (totals, rates, like-for-like change) and
 * "gap" sources (blank cells, centres that did not report).
 */
export function analyseSheet(sheet: Sheet): { calcs: Source[]; gaps: Source[] } {
  const { headers, rows } = sheet;
  if (!rows.length) return { calcs: [], gaps: [] };

  const { isNumericCol, periodCol, groupCol } = columns(sheet);
  const numCols = headers.map((_, j) => j).filter((j) => isNumericCol[j]);

  const periods = periodCol >= 0 ? unique(rows.map((r) => r[periodCol])) : ["All"];
  const groups = groupCol >= 0 ? unique(rows.map((r) => r[groupCol])) : [];
  const groupWord = groupCol >= 0 ? pretty(headers[groupCol]) : "row";
  const rowsIn = (p: string) => (periodCol >= 0 ? rows.filter((r) => r[periodCol] === p) : rows);
  const g = (r: string[]) => (groupCol >= 0 ? r[groupCol] : "");

  const calcs: Source[] = [];
  const gaps: Source[] = [];
  const addCalc = (text: string, label: string, show: string) =>
    calcs.push({ id: `C${calcs.length + 1}`, kind: "calc", label, text, show });
  const change = (a: number, b: number, unit: "%" | " points") => {
    const d = unit === "%" ? (a ? ((b - a) / a) * 100 : null) : b - a;
    if (d === null) return "";
    return Math.abs(d) < 0.05 ? " (no change)" : ` (${d > 0 ? "up" : "down"} ${Math.abs(d).toFixed(1)}${unit})`;
  };
  const addGap = (text: string) =>
    gaps.push({ id: `G${gaps.length + 1}`, kind: "gap", label: "Gap found in spreadsheet", text });

  const first = periods[0];
  const last = periods[periods.length - 1];
  const multi = periods.length > 1;

  // --- totals per period, plus like-for-like change between first and last period
  for (const j of numCols) {
    const name = pretty(headers[j]);
    const totals: { period: string; value: number; reported: number }[] = [];
    const parts = periods.map((p) => {
      const vals = rowsIn(p).map((r) => num(r[j])).filter((v): v is number => v !== null);
      if (!vals.length) return `${p}: no data`;
      totals.push({ period: p, value: sum(vals), reported: vals.length });
      return `${p}: ${fmt(sum(vals))} (${vals.length} of ${groups.length || rows.length} ${groupWord}s reported)`;
    });
    const avg = /avg|average|mean/i.test(headers[j]);
    let like: Figure["like"];
    const label = avg ? `Combined ${name} (added across ${groupWord}s)` : `Total ${name}`;
    // When different numbers of places reported each month, the month totals cannot be compared.
    // The like-for-like figure goes first so the model reaches for it, and the totals say why not to compare them.
    const uneven = new Set(totals.map((x) => x.reported)).size > 1;
    let text = `${label} — ${parts.join("; ")}.`;
    if (multi && groupCol >= 0) {
      const both = groups.filter((gr) => valueOf(rowsIn(first), gr, j) !== null && valueOf(rowsIn(last), gr, j) !== null);
      if (both.length) {
        const a = sum(both.map((gr) => valueOf(rowsIn(first), gr, j)!));
        const b = sum(both.map((gr) => valueOf(rowsIn(last), gr, j)!));
        const ch = a ? ((b - a) / a) * 100 : null;
        const lfl =
          `Like-for-like (${both.length} ${groupWord}s with data in both ${first} and ${last}): ${fmt(a)} → ${fmt(b)}` +
          (ch === null ? "." : `, a change of ${ch >= 0 ? "+" : ""}${ch.toFixed(1)}%.`);
        text = uneven
          ? `${label}. To compare ${first} with ${last}, use only this: ${lfl} Month totals, NOT comparable with each other because different numbers of ${groupWord}s reported — ${parts.join("; ")}.`
          : `${text} ${lfl}`;
        like = { from: first, to: last, a, b, change: ch, places: both.length };
      }
    }
    // The same figures in plain words, for the person reading the report.
    const byMonth = periods
      .map((p) => {
        const x = totals.find((y) => y.period === p);
        return x ? `${p} ${fmt(x.value)}` : `${p} not filled in`;
      })
      .join(", ");
    const show =
      `${cap(avg ? `${name}, added across ${groupWord}s` : name)}: ${byMonth}.` +
      (uneven ? ` Not every ${groupWord} sent figures every month.` : "") +
      (like ? ` In the same ${like.places} ${groupWord}s, ${first} to ${last}: ${fmt(like.a)} → ${fmt(like.b)}${change(like.a, like.b, "%")}.` : "");
    addCalc(text, `Calculated from spreadsheet · ${name}`, show);
    const figure: Figure = { name, average: avg, of: groups.length || rows.length, place: groupWord, like };
    Object.assign(calcs[calcs.length - 1], { totals, figure });
  }

  // --- rates: column A as a share of column B. Only when the names share a word, A ≤ B in every
  // row, B is filled wherever A is, and B is not itself an average. For each A keep the tightest B.
  const words = (h: string) => new Set(h.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2));
  for (const a of numCols) {
    let best: { b: number; den: number } | null = null;
    for (const b of numCols) {
      if (a === b || /pct|percent|%|rate/i.test(headers[a] + headers[b]) || /avg|average|mean/i.test(headers[b])) continue;
      const shared = [...words(headers[a])].some((w) => words(headers[b]).has(w));
      if (!shared) continue;
      if (rows.some((r) => num(r[a]) !== null && num(r[b]) === null)) continue;
      const pairs = rows
        .map((r) => [num(r[a]), num(r[b])] as const)
        .filter((p): p is readonly [number, number] => p[0] !== null && p[1] !== null);
      if (pairs.length < 2 || !pairs.every(([x, y]) => x <= y) || pairs.every(([x, y]) => x === y)) continue;
      const den = sum(pairs.map((p) => p[1]));
      if (!best || den < best.den || (den === best.den && Math.abs(b - a) < Math.abs(best.b - a))) best = { b, den };
    }
    if (best) {
      const b = best.b;

      const rateIn = (rs: string[][], only?: string[]) => {
        const ps = rs
          .filter((r) => !only || only.includes(g(r)))
          .map((r) => [num(r[a]), num(r[b])] as const)
          .filter((p): p is readonly [number, number] => p[0] !== null && p[1] !== null);
        const den = sum(ps.map((p) => p[1]));
        return ps.length && den ? { v: (sum(ps.map((p) => p[0])) / den) * 100, n: ps.length } : null;
      };
      const name = `${pretty(headers[a])} as a share of ${pretty(headers[b])}`;
      const parts = periods.map((p) => {
        const r = rateIn(rowsIn(p));
        return r ? `${p}: ${pct(r.v)} (${r.n} ${groupWord}s)` : `${p}: no data`;
      });
      let text = `${cap(name)} — ${parts.join("; ")}.`;
      let show = `${cap(name)}: ${periods
        .map((p) => {
          const r = rateIn(rowsIn(p));
          return r ? `${p} ${pct(r.v)}` : `${p} not filled in`;
        })
        .join(", ")}.`;
      if (multi && groupCol >= 0) {
        const both = groups.filter((gr) => rateIn(rowsIn(first), [gr]) && rateIn(rowsIn(last), [gr]));
        const r1 = rateIn(rowsIn(first), both);
        const r2 = rateIn(rowsIn(last), both);
        if (both.length && r1 && r2) {
          const d = r2.v - r1.v;
          text += ` Like-for-like (${both.length} ${groupWord}s with data in both ${first} and ${last}): ${pct(r1.v)} → ${pct(r2.v)}, a change of ${d >= 0 ? "+" : ""}${d.toFixed(1)} percentage points.`;
          show += ` In the same ${both.length} ${groupWord}s, ${first} to ${last}: ${pct(r1.v)} → ${pct(r2.v)}${change(r1.v, r2.v, " points")}.`;
        }
      }
      addCalc(text, `Calculated from spreadsheet · ${name}`, show);
    }
  }

  // --- gaps: groups that did not report, and blank cells
  if (periodCol >= 0 && groupCol >= 0) {
    for (const p of periods) {
      const present = new Set(rowsIn(p).map(g));
      const absent = groups.filter((gr) => !present.has(gr));
      if (absent.length) addGap(`No figures yet from ${list(absent)} for ${p}.`);
    }
  }
  for (const p of periods) {
    const rs = rowsIn(p);
    const perGroup = new Map<string, string[]>();
    for (const j of numCols) {
      const blank = rs.filter((r) => r[j] === "");
      if (!blank.length) continue;
      if (blank.length === rs.length && rs.length > 1) {
        addGap(`${cap(pretty(headers[j]))} was not filled in for ${p}.`);
      } else {
        for (const r of blank) perGroup.set(g(r), [...(perGroup.get(g(r)) ?? []), pretty(headers[j])]);
      }
    }
    for (const [gr, cols] of perGroup)
      addGap(`${gr || "One row"} has no ${list(cols, "or")} ${cols.length > 1 ? "figures" : "figure"} for ${p}.`);
  }

  return { calcs, gaps };

  function valueOf(rs: string[][], gr: string, j: number) {
    const r = rs.find((x) => g(x) === gr);
    return r ? num(r[j]) : null;
  }
}

const unique = (xs: string[]) => [...new Set(xs.filter(Boolean))];
const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const list = (xs: string[], and = "and") =>
  xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} ${and} ${xs[xs.length - 1]}`;
