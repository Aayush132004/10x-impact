import { test } from "node:test";
import assert from "node:assert/strict";
import { POST } from "../app/api/report/route";

const ask = (notes: string, sheet = "") =>
  POST(new Request("http://localhost/api/report", { method: "POST", body: JSON.stringify({ notes, sheet }) }));

test("text too big for the free AI gets a clear message, not 'busy, try again'", async () => {
  // About 21,000 characters: allowed in the box, but too much to send in one request.
  const notes = Array.from(
    { length: 220 },
    (_, i) => `[0${(i % 9) + 1}/04/26, 10:00 am] Asha (Field Coord, Nagpur): Session ${i + 1} done, children read picture books today`,
  ).join("\n");
  const res = await ask(notes);
  assert.equal(res.status, 413);
  assert.match((await res.json()).error, /more than the free AI service can read at once/);
});
