// Builds public/sample/example-files.zip: the made-up example as real files (an Excel sheet and a
// WhatsApp chat export), so people can try "Choose file" without copying anything.
// Run: npx tsx scripts/make-examples.mts
import { writeFileSync } from "node:fs";
import { strToU8, zipSync } from "fflate";
import * as XLSX from "xlsx";
import { SAMPLE_NOTES, SAMPLE_SHEET } from "../lib/sample";
import { parseSheet } from "../lib/sheet";

const { headers, rows } = parseSheet(SAMPLE_SHEET);
const cell = (v: string) => (v !== "" && /^-?\d+(\.\d+)?$/.test(v) ? Number(v) : v);
const sheet = XLSX.utils.aoa_to_sheet([headers, ...rows.map((r) => r.map(cell))]);
sheet["!cols"] = headers.map((h) => ({ wch: Math.max(10, h.length + 2) }));
const book = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(book, sheet, "Jan-Mar 2026");
const xlsx = new Uint8Array(XLSX.write(book, { type: "array", bookType: "xlsx" }) as ArrayBuffer);

const zip = zipSync({
  "Pune reading clubs - centres.xlsx": xlsx,
  "WhatsApp Chat with Reading Clubs Team.txt": strToU8(SAMPLE_NOTES),
  "README.txt": strToU8(
    "Made-up example data for trying Field notes to report.\r\n" +
      "Choose the .txt file under 'Team updates' and the .xlsx file under 'Numbers'.\r\n",
  ),
});
writeFileSync("public/sample/example-files.zip", zip);
console.log(`wrote public/sample/example-files.zip (${zip.length} bytes)`);
