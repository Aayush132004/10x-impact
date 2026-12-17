# Field notes to report

Add an NGO team's WhatsApp chat export and their Excel sheet (or a Google Sheet link, or pasted text). Get an honest one-page programme update, where every number links back to the data it came from, and anything missing is shown instead of hidden.

Built for the 10x Impact Labs AI Changemaker programme (Round 2, Impact Reporting). All sample data is made up: *Animal Helper* is an imaginary group that helps street animals in Indore.

## How it works

```
WhatsApp text ─┐
               ├─► parse into numbered sources (W1…, S1…)
Spreadsheet ───┘        │
                        ├─► code works out totals, % shares, like-for-like change (C1…)
                        ├─► code finds gaps: blank cells, centres that didn't report (G1…)
                        ▼
              LLM only READS: picks facts from the messages, each with the exact words
              it copied (evidence) and a type (activity, reach, story, plan…)
                        ▼
              code checks each fact: message exists, evidence is in it, every number
              is in the evidence, no names; a failing fact is dropped, never fixed
                        ▼
              code WRITES the report: sections from fact types, quotes word for word,
              figures and gaps from code, summary from code if the AI's can't be backed
                        ▼
              page shows a plain NGO-style update; "Show sources" reveals where each
              line came from; a red "Check" (with the reason) on anything to check
```

| File | What it does |
| --- | --- |
| `lib/files.ts` | Excel (.xlsx/.xls/.ods, via SheetJS), WhatsApp .zip exports (via fflate) and Google Sheet links → text |
| `app/api/sheet/route.ts` | Fetches a shared Google Sheet as CSV (docs.google.com links only) |
| `lib/strings.ts` | Every word on screen and in the report, in one place |
| `lib/notes.ts` | WhatsApp export / free-text notes → numbered messages |
| `lib/sheet.ts` | CSV / pasted Excel → rows, calculations and gaps (all maths lives here) |
| `lib/prompt.ts` | The reading prompt: what facts to pick and the exact words to copy |
| `lib/llm.ts` | OpenAI-compatible call: Groq (one or more keys, shared out), then OpenRouter if one is set up |
| `lib/build.ts` | Builds sources; `checkFact` checks each fact the model read; `toReport` writes the report from the checked facts |
| `lib/verify.ts` | Checks numbers (digits and words) and quotes against the cited sources, and flags totals compared across different numbers of centres |
| `app/api/report/route.ts` | The one API route |
| `app/page.tsx` | The landing page: the problem, how it works, Get started. Its example report is the one the app builds from the sample data |
| `app/make/page.tsx` | The app itself, at /make: add data, making the report, the report |
| `components/ReportView.tsx` | The report page: letterhead, at-a-glance figures, sections, "Show sources", "Check" notes, sharing |
| `components/DisplayMenu.tsx`, `lib/prefs.ts` | Colours and text size, saved on the device |
| `components/SheetPreview.tsx` | The first rows of the spreadsheet as the app read them |
| `app/globals.css` | All styles, including the three colour themes and print |
| `components/ExampleDialog.tsx` | "Download the example files": the zip plus step-by-step instructions |
| `scripts/make-examples.mts` | Builds `public/sample/example-files.zip` (the example as a real .xlsx and chat .txt) |
| `scripts/eval.mts` | Runs the live model N times on the example and writes every line next to its source, for reading by hand |
| `tests/` | Regression tests; `facts.test.ts` covers the fact checks and report assembly, `fixtures/` holds a second made-up dataset |

## Design

The report looks like a plain printed NGO update on warm paper: a letterhead (organisation, period, date), up to three
figures worked out by code, and short sections: Highlights, Who we reached, Progress, Stories from the field,
Challenges, Next steps. Few numbers, no jargon. "Show sources" adds numbers that open the message or sheet row behind each
line; they are never printed or copied to WhatsApp.
There are no scores, badges or "verified" stamps. One colour carries meaning: **red** marks a line to **Check** before
sharing, always with the reason. A line without a mark is not
"proven right": the model can still use a real number with the wrong meaning, which is why its sources stay one tap away.

- **Colours:** Paper ("register green", default), Night and Sunlight (strongest contrast, for reading outdoors).
  **Text size:** Normal or Large. Saved on the device and applied before the page first paints.
- **Print / Save as PDF** always uses the Paper look; the full list of sources prints after the report.
- Fonts: Mukta (Ek Type, India; also covers Devanagari, for Hindi words quoted from the chat) for the interface, Literata for the report.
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
npm test        # regression tests: parsing, maths, gaps, number checking, fact checks, report assembly
npm run lint
npm run build

# live check (uses your keys): 3 runs, 20 s apart; writes a side-by-side file to your temp folder
npx tsx --env-file=.env.local scripts/eval.mts 3
```

Last eval (3 runs on the example): 29 of 33 facts used, 36 report lines, 0 marked Check, no made-up facts found on reading.

## Deploy (free)

1. Push this folder to a GitHub repo (or run `npx vercel` from this folder).
2. Import it in Vercel. The framework (Next.js) is detected automatically.
3. Add `GROQ_API_KEY` (one key or several, comma-separated) under Settings → Environment Variables, then redeploy.
   `OPENROUTER_API_KEY` is optional and is used only together with `OPENROUTER_MODEL`.
