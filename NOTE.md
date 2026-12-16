# Field notes to report: the thinking behind it

**The problem.** Most NGO teams already have the data they need. It sits in a WhatsApp group, an Excel sheet and people's heads, and only gets pulled together when a funder asks, so reporting is a chore and the learning comes late. There are two problems here. The first is effort. The second is trust: an AI summary that sounds confident but invents a number is worse than no summary. The brief says "never overclaim", so I built the tool around trust.

**The approach.** A programme manager adds the two things they already have, the WhatsApp chat export and the Excel file (or a Google Sheet link; nobody needs to know what a CSV is), presses one button, and gets a one-page update in English or Hindi that they can copy into WhatsApp or save as a PDF. It ends with *Questions worth asking*, because a report is only useful if it helps the team decide what to look at next.

**Key decisions**
- **The AI writes the words. Code does the maths.** Totals, shares and changes are calculated in code from the sheet, and the model may only copy them. The key figures at the top are taken straight from that code.
- **Every number points to its source.** Each line has small footnote numbers. Tap one and you see the WhatsApp message or sheet row behind it. After the model writes the report, code checks every line:
  - Is each number (digits or words like "four") in the source it cites?
  - Does the line compare totals that cover a different number of centres? That makes growth look bigger than it is, and it was the model's most common mistake.

  A failing line is marked **Check**, with the reason in plain words. In testing, these checks caught a "24 parents" that the message gave as 14, and a planned-vs-held mix-up. They cannot catch every wrong meaning, so the sources stay one tap away.
- **Gaps are found by code.** Blank cells and centres that didn't report always appear under *What we don't know yet*. The AI cannot leave them out.
- **No decoration that claims more than it knows.** Earlier versions had a "9/9 numbers found" score. I removed it because it read like a grade, and a found number is not a correct sentence. The page shows only the report, plus a red mark where action is needed.
- **Made for the people who use it.** Plain words, a Hindi interface, large text and high-contrast settings, and phone-first layouts. Nothing is stored on a server. The app runs on Groq's free tier with several keys shared out, and falls back to a clearly labelled saved example if the AI is down.

**Assumptions.** WhatsApp dates are day/month. Sheets have one header row, plus a month column and a centre column. The sample NGO and all names are made up, and the sample data contains planted problems (a missing centre, a delayed test, a WhatsApp number that disagrees with the sheet).

**How I used AI.** Claude (in Claude Code) was my pair programmer. It helped me compare the challenges, research free LLM APIs, draft the sample data, design the screens, write and review the code, and test the app in a real browser. Inside the product, gpt-oss-120b on Groq writes the narrative. I ran it many times, read each report line by line, and turned its recurring mistakes into code checks. I decided what the AI is *not* allowed to do: maths, uncited numbers, naming children, and claiming cause and effect.

**What I'd improve.** Test it with a real programme manager. Let users fix a flagged line in place. Catch more wrong meanings (a real number used for the wrong thing). Add voice notes and Marathi. Build trends quarter on quarter.
