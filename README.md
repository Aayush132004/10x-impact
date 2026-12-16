# Field notes to report

Paste an NGO team's WhatsApp updates and a spreadsheet. Get an honest one-page programme update where every number links back to the data it came from, and anything missing is shown instead of hidden.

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
              page shows the report: a blue tick where every number was found,
              a red "?" on anything to check, gaps highlighted, tags to see each source
```

| File | What it does |
| --- | --- |
| `lib/notes.ts` | WhatsApp export / free-text notes → numbered messages |
| `lib/sheet.ts` | CSV / pasted Excel → rows, calculations and gaps (all maths lives here) |
| `lib/prompt.ts` | System prompt and output shape |
| `lib/llm.ts` | OpenAI-compatible call: Groq (one or more keys, shared out), then OpenRouter if one is set up |
| `lib/build.ts` | Builds sources; coerces the model's JSON into a safe shape |
| `lib/verify.ts` | Checks numbers and quotes against the cited sources |
| `app/api/report/route.ts` | The one API route |
| `app/page.tsx` | The 3-step UI: paste, making the report, the report |
| `components/ReportView.tsx` | The report page: margin ticks, red-pen flags, source tags, sharing |
| `components/DisplayMenu.tsx`, `lib/prefs.ts` | Theme and text size, saved on the device |
| `components/SheetPreview.tsx` | The first rows of the spreadsheet as the app read them |
| `app/globals.css` | All styles, including the four themes and print |

## Design

The interface looks like a marked school exercise book, so it reads at a glance for people who don't use much tech:
a **blue tick** in the margin means every number in that line was found in your data, a **red-pen "?"** with a wavy
underline means "check this before sharing", and a **yellow highlighter** marks what we don't know yet. The circled
score at the top (for example "11/11 numbers found") counts the lines whose numbers were checked.
A tick means the numbers were found, not that the sentence is right: the model can still use a real number with the
wrong meaning, so every line keeps its source tag to compare.

- **Themes:** Paper (default), Night, Classroom (chalkboard) and Sunlight (strongest contrast, for reading outdoors).
  **Text size:** Normal or Large. The choice is saved on the device and applied before the page first paints.
- **Print / Save as PDF** always uses the Paper look, whatever theme is on.
- Fonts: Mukta (Ek Type, India; also covers Devanagari), Literata for the report, Kalam for the teacher's marks.
- Pasted updates stay in the browser tab (`sessionStorage`) and are gone when the tab is closed.

The screens were designed first in Claude Design: https://claude.ai/artifact/6fTGLbLBFGJcVAcMMmUFbZ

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
npm test        # regression tests for parsing, maths, gaps and number checking
npm run lint
npm run build
```

## Deploy (free)

1. Push this folder to a GitHub repo (or run `npx vercel` from this folder).
2. Import it in Vercel. The framework (Next.js) is detected automatically.
3. Add `GROQ_API_KEY` (one key or several, comma-separated) under Settings → Environment Variables, then redeploy.
   `OPENROUTER_API_KEY` is optional and is used only together with `OPENROUTER_MODEL`.
