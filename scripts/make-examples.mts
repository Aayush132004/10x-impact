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

const CHAT = "WhatsApp Chat with Animal Helper Team.txt";
const EXCEL = "Animal Helper - Jan-Mar 2026.xlsx";

const zip = zipSync({
  [EXCEL]: xlsx,
  [CHAT]: strToU8(SAMPLE_NOTES),
  "How to use these files.txt": strToU8(
    [
      "Made-up example data for Animal Helper, an imaginary group that helps street animals in Indore.",
      "No real people or real organisation.",
      "",
      "1. Open Field notes to report and press Get started.",
      "2. Press 'Clear and use my own'.",
      `3. Under 'WhatsApp chat or field notes', press 'Choose WhatsApp chat file' and pick: ${CHAT}`,
      `4. Under 'Spreadsheet', press 'Choose Excel file' and pick: ${EXCEL}`,
      "5. Optional: type Animal Helper as the organisation name.",
      "6. Press 'Make the report'.",
      "",
    ].join("\r\n"),
  ),
});
writeFileSync("public/sample/example-files.zip", zip);
console.log(`wrote public/sample/example-files.zip (${zip.length} bytes)`);
