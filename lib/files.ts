// Turning the files people actually have (Excel, a WhatsApp export, a Google Sheet link) into the plain text
// the rest of the app already understands. Nothing here sends data anywhere.
import { strFromU8, unzipSync } from "fflate";

export type Workbook = { names: string[]; csv: (name: string) => string };

/** Reads .xlsx / .xls / .ods (and .csv) in the browser. SheetJS is loaded only when a file is chosen. */
export async function readWorkbook(data: ArrayBuffer): Promise<Workbook> {
  const XLSX = await import("xlsx");
  const book = XLSX.read(data, { type: "array", cellDates: true });
  const names = book.SheetNames.filter((n) => {
    const ws = book.Sheets[n];
    return ws && ws["!ref"];
  });
  return {
    names,
    // Dates come out as the user sees them ("Jan-26", "01/01/2026"), not as Excel serial numbers.
    csv: (name) => XLSX.utils.sheet_to_csv(book.Sheets[name], { blankrows: false, dateNF: "mmm yyyy" }).trim(),
  };
}

/** WhatsApp "Export chat" gives a .txt on Android and a .zip (with _chat.txt inside) on iPhone. */
export function chatFromZip(data: Uint8Array): string | null {
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(data, { filter: (f) => /\.txt$/i.test(f.name) && !f.name.startsWith("__MACOSX") });
  } catch {
    return null;
  }
  const names = Object.keys(files);
  const pick = names.find((n) => /(^|\/)_?chat\.txt$/i.test(n)) ?? names.find((n) => /whatsapp/i.test(n)) ?? names[0];
  return pick ? strFromU8(files[pick]).replace(/^﻿/, "") : null;
}

const SHEET_LINK = /^https:\/\/docs\.google\.com\/spreadsheets\/d\/([A-Za-z0-9_-]{20,})(?:[/?#]|$)/;

/**
 * The CSV export address for a Google Sheet share link, or null if the text is not one.
 * Only docs.google.com links are accepted, so the server can never be pointed at another address.
 */
export function googleCsvUrl(link: string): string | null {
  const text = link.trim();
  const m = SHEET_LINK.exec(text);
  if (!m) return null;
  const gid = /[#?&]gid=(\d+)/.exec(text)?.[1];
  return `https://docs.google.com/spreadsheets/d/${m[1]}/export?format=csv${gid ? `&gid=${gid}` : ""}`;
}
