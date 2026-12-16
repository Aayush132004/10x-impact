import { test } from "node:test";
import assert from "node:assert/strict";
import * as XLSX from "xlsx";
import { strToU8, zipSync } from "fflate";
import { chatFromZip, googleCsvUrl, readWorkbook } from "../lib/files";
import { parseSheet } from "../lib/sheet";

test("an Excel workbook is read as CSV, sheet by sheet, skipping empty sheets", async () => {
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    book,
    XLSX.utils.aoa_to_sheet([
      ["month", "centre", "sessions_held"],
      ["Jan", "Yerawada", 12],
      ["Jan", "Hadapsar", 11],
    ]),
    "Jan-Mar",
  );
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([]), "Empty");
  const bytes = XLSX.write(book, { type: "array", bookType: "xlsx" }) as ArrayBuffer;

  const wb = await readWorkbook(bytes);
  assert.deepEqual(wb.names, ["Jan-Mar"]);
  const csv = wb.csv("Jan-Mar");
  assert.equal(csv, "month,centre,sessions_held\nJan,Yerawada,12\nJan,Hadapsar,11");
  assert.equal(parseSheet(csv).rows.length, 2);
});

test("an iPhone WhatsApp export zip gives back the chat text", () => {
  const zip = zipSync({
    "_chat.txt": strToU8("﻿[06/01/26, 6:40 pm] Rahul: 18 bachche aaye"),
    "IMG-0001.jpg": new Uint8Array([1, 2, 3]),
  });
  assert.equal(chatFromZip(zip), "[06/01/26, 6:40 pm] Rahul: 18 bachche aaye");
  assert.equal(chatFromZip(new Uint8Array([1, 2, 3])), null);
});

test("only Google Sheets links become a fetch address", () => {
  const id = "1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789";
  assert.equal(
    googleCsvUrl(`https://docs.google.com/spreadsheets/d/${id}/edit#gid=42`),
    `https://docs.google.com/spreadsheets/d/${id}/export?format=csv&gid=42`,
  );
  assert.equal(googleCsvUrl(`  https://docs.google.com/spreadsheets/d/${id}/edit?usp=sharing `), `https://docs.google.com/spreadsheets/d/${id}/export?format=csv`);
  assert.equal(googleCsvUrl(`https://evil.example/spreadsheets/d/${id}`), null);
  assert.equal(googleCsvUrl(`https://docs.google.com.evil.example/spreadsheets/d/${id}`), null);
  assert.equal(googleCsvUrl(`http://docs.google.com/spreadsheets/d/${id}`), null);
  assert.equal(googleCsvUrl("http://169.254.169.254/latest/meta-data"), null);
});
