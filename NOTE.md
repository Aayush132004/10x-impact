# Field notes to report: the thinking behind it

**The problem.** Most NGO teams already have the data they need. It sits in a WhatsApp group, an Excel sheet and people's heads, and only gets pulled together when a funder asks, so reporting is a chore and the learning comes late. There are two problems here. The first is effort. The second is trust: an AI summary that sounds confident but invents a number is worse than no summary. The brief says "never overclaim", so I built the tool around trust.

**The approach.** A programme manager adds the two things they already have, the WhatsApp chat export and the Excel file (or a Google Sheet link; nobody needs to know what a CSV is), presses one button, and gets a one-page update that they can copy into WhatsApp or save as a PDF. It reads like a real NGO update (highlights, who we reached, progress, stories from the field, challenges, next steps), with only the few numbers a funder needs.

**Key decisions**
- **The AI only reads. Code writes the report.** The model does not write the report. It picks facts out of the messages, and for each fact it must copy the exact words it read them from. Code then checks every fact before it is used:
  - Was the message really sent, and are the copied words really in it?
  - Is every number in the fact (digits or words like "four") also in those copied words?
  - Does the fact name a person? Stories are quoted word for word, with only the sender's role shown.

  A fact that fails is left out, never "fixed". Code then places the facts into the sections, adds the figures and the gaps, and writes the summary itself if the model's summary has a number it can't back up or claims a cause ("because", "led to").
- **Code does all the maths.** Totals and changes come from the sheet, and are only compared across the same centres. The figures at the top are taken straight from that code.
- **Gaps are found by code.** Blank cells and centres that didn't report go under *Challenges*, in plain words.
- **Every line can show its source.** Press *Show sources* and small numbers open the WhatsApp message or sheet row behind each line. If a line still fails a final number check, it is marked **Check**, with the reason in plain words.
- **No decoration that claims more than it knows.** No scores, grades or "verified" stamps: a found number is not a correct sentence.
- **Made for the people who use it.** Plain words, Hinglish chats read as they are, large text and high-contrast settings, phone-first layouts, and a step-by-step guide for the example files. Nothing is stored on a server. If the AI is down, the app shows a clearly labelled saved example.

**Testing.** I ran the live model 3 times on the example (`scripts/eval.mts`) and read every line next to its source. 29 of 33 facts were used; the 4 left out had numbers not in the copied words, words not in the message, or were repeats. 36 report lines, 0 marked Check, and I found no made-up fact. Regression tests cover each check.

**Assumptions.** WhatsApp dates are day/month. Sheets have one header row, plus a month column and an area column. The example NGO, *Animal Helper* in Indore, and all names are made up, and the data contains planted problems (an area that didn't report in March, a blank cell).

**How I used AI.** Claude (in Claude Code) was my pair programmer: comparing the challenges, drafting the sample data, designing the screens, writing and reviewing code, and testing in a real browser. Inside the product, gpt-oss-120b on Groq reads the messages. Early versions let it write the report, and it sometimes mixed numbers up or explained causes the team never wrote. So I took the writing away from it.

**What I'd improve.** Test it with a real programme manager. Let users fix a line in place. Add voice notes and Hindi/Marathi reports. Build trends quarter on quarter.
