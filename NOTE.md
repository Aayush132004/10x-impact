# Field notes to report: the thinking behind it

**How I understood the problem.** Most NGO teams already have the data they need. It just sits in a WhatsApp group, a spreadsheet and people's heads, and it only gets pulled together when a funder asks. By then the report is a chore and the learning is late. I saw two problems. The first is effort: turning scattered updates into something readable. The second is trust: an AI summary that sounds confident but invents a number is worse than no summary. The brief says "never overclaim", so I made trust the centre of the design.

**How I approached it.** I picked Impact Reporting and kept it to three steps a programme manager can do on a phone: paste, press one button, read and share. I added a small "impact intelligence" layer, *Questions worth asking*, because a report is only useful if it helps the team decide what to look at next.

**Key decisions**
- **The AI writes the words. Code does the maths.** Totals, percentages and before/after changes are calculated in code from the spreadsheet, and the model may only copy them. LLMs are bad at arithmetic, and a wrong percentage is exactly how overclaiming happens.
- **Every number points to its source.** Each line carries tappable labels such as "WhatsApp 14 Mar", "Row 20" or "Total children enrolled". After the model writes the report, code checks that every number appears in the source it cites. Anything that fails is marked in red: "please check before sharing". This catches invented numbers, but not a real number used with the wrong meaning: in testing, the model once called 96 *planned* sessions *held*, and that line still got a tick. So the report asks people to tap a line's tag and compare before they share.
- **Gaps are found by code, not left to the model.** Blank cells and centres that didn't report always appear under *What we don't know yet*, so the AI cannot quietly leave them out.
- **Like-for-like comparisons.** When a centre is missing in one month, changes are worked out only on the centres that reported in both months, and the model is told to compare only those.
- **A look everyone already knows how to read.** The report looks like a marked exercise book: a blue tick in the margin when every number in a line was found in the team's data, a red-pen "?" when it needs checking, and a yellow highlighter on what we don't know yet. No dashboards or jargon. There are four themes, including a high-contrast one for reading outdoors, and a Large text setting.
- **Free and robust.** The app uses Groq's free tier and can share requests across several keys, moving to the next one when a key is at its limit. An OpenRouter fallback is optional. If no AI service answers, the sample data shows a saved example that is clearly labelled as saved. Nothing is stored on a server.

**Assumptions.** WhatsApp dates are read day/month (Indian format). Spreadsheets have one header row, plus a month column and a centre column. Rows are in time order. The sample NGO and all names are made up, and the sample data contains deliberate problems (a missing centre, a delayed test, a WhatsApp number that disagrees with the sheet) to show how the tool handles messy reality.

**How I used AI.** I used Claude (in Claude Code) as a pair programmer and thinking partner: to compare the four challenges, research which free LLM APIs still have usable limits, draft the realistic sample data, design the screens in Claude Design before building them, write and review the code, and test the app in a real browser at phone and desktop sizes, in every theme. Inside the product, OpenAI's open-weight gpt-oss-120b, served free by Groq, writes the narrative. I ran it on the sample data many times, read each report line by line, and changed the prompt and the checks based on its mistakes. The saved example was written with Claude while building the app and is checked by the same code; it reads more carefully than most live reports, which is why the checks and tags matter. I made the decisions about what the AI is *not* allowed to do: maths, uncited numbers, naming children, or claiming cause and effect.

**What I'd improve with more time**
- Test it with a real programme manager and change it based on what confuses them.
- Add a Hindi/Marathi interface, and voice-note input for field staff.
- Compare quarter on quarter, so trends build up over time instead of each report standing alone.
- Let users correct a flagged line and save that correction.
- Catch more mistakes in code: comparing totals from months when different centres reported (the model's most common slip), numbers written as words ("four centres"), and message numbers that disagree with the sheet (the model caught the planted one in only 1 of the 8 test reports I read).
- Handle more spreadsheet shapes, such as several tabs or dates instead of month names.
