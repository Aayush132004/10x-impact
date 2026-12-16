# Field notes to report

Add an NGO team's WhatsApp chat export and their Excel sheet (or a Google Sheet link, or pasted text). Get an honest one-page programme update, in English or Hindi, where every number links back to the data it came from, and anything missing is shown instead of hidden.

Built for the 10x Impact Labs AI Changemaker programme (Round 2, Impact Reporting). All sample data is made up.

## How it works

```
WhatsApp text ─┐
               ├─► parse into numbered sources (W1…, S1…)
Spreadsheet ───┘        │
                        ├─► code works out totals, % shares, like-for-like change (C1…)
                        ├─► code finds gaps: blank cells, centres that didn't report (G1…)
                        ▼
              LLM writes the report as JSON, citing source ids
                        ▼
              code checks every number against the sources it cites
                        ▼
              page shows the report: footnote numbers that open each source,
              a red "Check" (with the reason) on anything to check, gaps in a box
```

| File | What it does |
| --- | --- |
| `lib/files.ts` | Excel (.xlsx/.xls/.ods, via SheetJS), WhatsApp .zip exports (via fflate) and Google Sheet links → text |
| `app/api/sheet/route.ts` | Fetches a shared Google Sheet as CSV (docs.google.com links only) |
| `lib/i18n.ts` | Every word on screen and in the report, in English and Hindi |
| `lib/notes.ts` | WhatsApp export / free-text notes → numbered messages |
| `lib/sheet.ts` | CSV / pasted Excel → rows, calculations and gaps (all maths lives here) |
| `lib/prompt.ts` | System prompt and output shape |
| `lib/llm.ts` | OpenAI-compatible call: Groq (one or more keys, shared out), then OpenRouter if one is set up |
| `lib/build.ts` | Builds sources; coerces the model's JSON into a safe shape |
| `lib/verify.ts` | Checks numbers (digits and words) and quotes against the cited sources, and flags totals compared across different numbers of centres |
| `app/api/report/route.ts` | The one API route |
| `app/page.tsx` | The 3-step UI: paste, making the report, the report |
| `components/ReportView.tsx` | The report page: letterhead, key figures, footnotes and sources, "Check" notes, sharing |
| `components/DisplayMenu.tsx`, `lib/prefs.ts` | Colours and text size, saved on the device |
| `components/SheetPreview.tsx` | The first rows of the spreadsheet as the app read them |
| `app/globals.css` | All styles, including the three colour themes and print |
| `scripts/make-examples.mts` | Builds `public/sample/example-files.zip` (the example as a real .xlsx and chat .txt) |

## Design

The report looks like a plain printed NGO update on warm paper: a letterhead (organisation, period, date), up to three
key figures worked out by code, short sections, and footnote numbers that open the message or sheet row behind a line.
There are no scores, badges or "verified" stamps. Two colours carry meaning: **red** marks a line to **Check** before
sharing (always with the reason), and **ochre** boxes what the data does not cover yet. A line without a mark is not
"proven right": the model can still use a real number with the wrong meaning, which is why its sources stay one tap away.

- **Language:** English or Hindi, one button in the top bar. Hindi reports keep numbers as 0-9 digits so they are checked too.
- **Colours:** Paper ("register green", default), Night and Sunlight (strongest contrast, for reading outdoors).
  **Text size:** Normal or Large. Saved on the device and applied before the page first paints.
- **Print / Save as PDF** always uses the Paper look; the full list of sources prints after the report.
- Fonts: Mukta (Ek Type, India; also Devanagari) for the interface and Hindi reports, Literata for English reports.
- Added updates stay in the browser tab (`sessionStorage`) and are gone when the tab is closed. Excel and zip files are
  read in the browser; only a Google Sheet link goes through the server, to fetch the shared sheet.

## Run locally

```bash
npm install
cp .env.example .env.local   # add GROQ_API_KEY: one key, or several separated by commas
npm run dev
```

The page opens with made-up example data already filled in. Without any key, it still works with that example and shows a saved report, clearly labelled as saved.

**Free limits (checked December 2026).** The default model is `openai/gpt-oss-120b` on Groq. A free Groq organization gets
100 requests a day and 8,000 tokens a minute for it, and one report uses about 5,000 tokens, so each key makes about one
report a minute. With several keys the app starts at a random one and moves on when a key is at its limit. Text too big
to fit in one request (about 20,000 characters once read) gets a clear "please paste one month at a time" message.

```bash
npm test        # regression tests: files, parsing, maths, gaps, number checking, Hindi, key rotation
npm run lint
npm run build
```

## Deploy (free)

1. Push this folder to a GitHub repo (or run `npx vercel` from this folder).
2. Import it in Vercel. The framework (Next.js) is detected automatically.
3. Add `GROQ_API_KEY` (one key or several, comma-separated) under Settings → Environment Variables, then redeploy.
   `OPENROUTER_API_KEY` is optional and is used only together with `OPENROUTER_MODEL`.
