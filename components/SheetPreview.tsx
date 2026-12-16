import { pretty, type Sheet, type SheetSummary } from "@/lib/sheet";

const heading = (h: string) => {
  const p = pretty(h);
  return p.charAt(0).toUpperCase() + p.slice(1);
};

/** The first rows exactly as the app read them, so a wrong paste is easy to spot. */
export default function SheetPreview({ sheet, info }: { sheet: Sheet; info: SheetSummary }) {
  const rows = sheet.rows.slice(0, 3);
  const blank = info.blankCells;
  const num = (j: number) => (info.numeric[j] ? "num" : undefined);

  return (
    <div className="preview">
      <p className="preview-note">
        The first {rows.length === 1 ? "row" : `${rows.length} rows`}, as we read them.{" "}
        {blank ? (
          <>
            <mark>
              {blank} {blank === 1 ? "cell is" : "cells are"} blank
            </mark>{" "}
            and the report will list {blank === 1 ? "it" : "them"}.
          </>
        ) : (
          "Every number cell is filled in."
        )}
      </p>
      <div className="table-scroll" role="region" aria-label="First rows of your spreadsheet" tabIndex={0}>
        <table className="pv" style={{ minWidth: `max(100%, ${sheet.headers.length * 6.5}rem)` }}>
          <thead>
            <tr>
              {sheet.headers.map((h, j) => (
                <th key={j} scope="col" className={num(j)}>
                  {heading(h)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                {r.map((c, j) => (
                  <td key={j} className={num(j)}>
                    {c || <span className="blank">blank</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
