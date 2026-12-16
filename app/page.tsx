import Link from "next/link";
import DisplayMenu from "@/components/DisplayMenu";
import { Icon } from "@/components/Icons";
import { t } from "@/lib/strings";

// The landing page. Every message, row and number on it comes from the made-up example data
// (data/sample-*), worked out by the same code the app uses, so the page claims nothing the app can't show.

const CHAT = [
  { who: "Rahul, Yerawada", when: "10 Mar", text: "Yerawada now 35 kids! We need one more volunteer here" },
  { who: "Sana, Hadapsar", when: "17 Mar", text: "Hadapsar endline test not done yet, exams in the school this week. Will try after Holi" },
  { who: "Meena, Programme Lead", when: "21 Mar", text: "Kothrud coordinator on leave, no March data from Kothrud yet" },
];

const SHEET: [string, string, string][] = [
  ["Yerawada", "12", "11"],
  ["Hadapsar", "9", ""],
  ["Viman Nagar", "2", "6"],
];

export default function Landing() {
  return (
    <div className="app lp">
      <header className="topbar">
        <div className="wrap topbar-in">
          <Link className="brand" href="/">
            {t.appName}
          </Link>
          <span className="lp-top-actions">
            <DisplayMenu />
            <Link className="btn primary small" href="/make">
              Get started
            </Link>
          </span>
        </div>
      </header>

      <main>
        {/* ---- the hook */}
        <section className="wrap lp-hero" aria-labelledby="lp-title">
          <div className="lp-hero-text">
            <h1 id="lp-title">
              Your team already wrote this quarter’s report. It’s buried in a WhatsApp group and a spreadsheet.
            </h1>
            <p className="lp-lede">
              Field notes to report turns the two into an honest one-page update for your funders. The app does the maths, AI
              writes the words, and every number is checked against your own data before you share it.
            </p>
            <div className="lp-cta">
              <Link className="btn primary big" href="/make">
                Get started
                <Icon name="arrow" />
              </Link>
              <a className="link" href="/sample/example-files.zip" download>
                Download the example files
              </a>
            </div>
            <p className="lp-small">No sign-up. Starts with example data, so you can try it in a minute.</p>
          </div>

          <figure className="lp-pile" aria-label="An example of what a team has at the end of a quarter">
            <figcaption>What you have on 31 March</figcaption>
            <div className="lp-chat">
              {CHAT.map((m) => (
                <p key={m.when} className="lp-bubble">
                  <span className="lp-who">
                    {m.who} · {m.when}
                  </span>
                  {m.text}
                </p>
              ))}
            </div>
            <table className="lp-sheet">
              <caption>Centres – March</caption>
              <thead>
                <tr>
                  <th scope="col">Centre</th>
                  <th scope="col">Sessions held</th>
                  <th scope="col">Reading at level</th>
                </tr>
              </thead>
              <tbody>
                {SHEET.map(([c, s, r]) => (
                  <tr key={c}>
                    <th scope="row">{c}</th>
                    <td>{s}</td>
                    <td>{r || <span className="lp-blank">blank</span>}</td>
                  </tr>
                ))}
                <tr className="lp-missing">
                  <th scope="row">Kothrud</th>
                  <td colSpan={2}>no row this month</td>
                </tr>
              </tbody>
            </table>
          </figure>
        </section>

        {/* ---- the problem */}
        <section className="lp-band" aria-labelledby="lp-problem">
          <div className="wrap">
            <h2 id="lp-problem" className="lp-h2">
              Report week, every quarter
            </h2>
            <div className="lp-problems">
              <article>
                <h3>The stories are in the chat</h3>
                <p>
                  The moment a child read a newspaper for the first time is message 19 of a three-month group chat, between
                  a reminder and a photo. Someone has to scroll back and find it.
                </p>
              </article>
              <article>
                <h3>The numbers have holes</h3>
                <p>
                  A coordinator goes on leave and a centre misses a month. A test isn’t done because of school exams. Blank
                  cells are easy to skip, and harder to admit to a funder.
                </p>
              </article>
              <article>
                <h3>A chatbot makes it look finished</h3>
                <p>
                  Paste it all into an AI chat and you get a confident paragraph. Some of the numbers will be right. Nothing
                  tells you which ones.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* ---- the trap, with the example's real numbers */}
        <section className="wrap lp-trap" aria-labelledby="lp-trap-title">
          <h2 id="lp-trap-title" className="lp-h2">
            The quiet mistake in most reports
          </h2>
          <p className="lp-section-lede">
            In the example data, 8 centres reported in January but only 7 in March, because Kothrud’s numbers never came in.
            Watch what that does to a simple total.
          </p>
          <div className="lp-compare">
            <div className="lp-side wrong">
              <p className="lp-side-label">Adding up each month</p>
              <p className="lp-big">
                90 <span aria-hidden="true">→</span>
                <span className="sr-only">to</span> 67
              </p>
              <p className="lp-side-sub">sessions held, January to March</p>
              <p className="lp-verdict">Looks like a 26% drop.</p>
            </div>
            <div className="lp-side right">
              <p className="lp-side-label">The same 7 centres both months</p>
              <p className="lp-big">
                78 <span aria-hidden="true">→</span>
                <span className="sr-only">to</span> 67
              </p>
              <p className="lp-side-sub">sessions held, January to March</p>
              <p className="lp-verdict">A 14.1% drop. Still worth asking about, but half the alarm.</p>
            </div>
          </div>
          <p className="lp-after">
            It hides good news too: the totals say enrolment rose 21%, but in the same centres it rose <strong>37.9%</strong>.
            Field notes to report only compares like with like, and marks any line that doesn’t.
          </p>
        </section>

        {/* ---- how it works */}
        <section className="lp-band" aria-labelledby="lp-how">
          <div className="wrap">
            <h2 id="lp-how" className="lp-h2">
              How it works
            </h2>
            <ol className="lp-steps">
              <li>
                <h3>Add what you already have</h3>
                <p>
                  The chat file WhatsApp exports for you, and your Excel file or a Google Sheet link. No templates, no new
                  forms, nothing to learn.
                </p>
              </li>
              <li>
                <h3>The app counts, AI writes</h3>
                <p>
                  Totals, percentages and month-to-month changes are worked out by the app. The AI only writes the sentences,
                  and each one must point to the message or row it came from.
                </p>
              </li>
              <li>
                <h3>Check, then share</h3>
                <p>
                  Every number is looked up in the data it points to. Any line that fails gets a red “Check” mark and the
                  reason. Then copy it into WhatsApp or save it as a PDF.
                </p>
              </li>
            </ol>
          </div>
        </section>

        {/* ---- what you get */}
        <section className="wrap lp-get" aria-labelledby="lp-get-title">
          <div className="lp-get-text">
            <h2 id="lp-get-title" className="lp-h2">
              A report you can stand behind
            </h2>
            <ul className="lp-promises">
              <li>
                <strong>No invented numbers.</strong> If a figure is not in your data, it does not go in.
              </li>
              <li>
                <strong>Fair comparisons.</strong> Months are only compared across the same centres.
              </li>
              <li>
                <strong>Gaps said out loud.</strong> Blank cells and missing centres get their own box, so the funder hears
                it from you.
              </li>
              <li>
                <strong>Your team’s own words.</strong> Quotes come from the chat, marked when they are reworded.
              </li>
              <li>
                <strong>Nothing kept.</strong> Your data is not saved by this site. It is sent once to an AI service to write
                the report.
              </li>
            </ul>
          </div>

          <figure className="lp-paper" aria-label="Part of an example report">
            <p className="lp-paper-tag">From the example report (made-up data)</p>
            <p className="lp-paper-h">What we did</p>
            <p className="lp-line">
              Sessions held fell from 78 in January to 67 in March in the 7 centres that reported both months.
              <sup className="lp-fn">1</sup>
            </p>
            <p className="lp-line flagged">
              <span className="lp-check">Check</span>
              Sessions held fell from 90 in January to 67 in March.
              <span className="lp-check-note">
                This compares totals that cover a different number of places. Use the figures for the same places in both
                months.
              </span>
            </p>
            <p className="lp-paper-h">Voices from the field</p>
            <blockquote className="lp-quote">
              “didi ab main akhbaar padh leta hoon” <span>(I can read the newspaper now)</span>
              <footer>A boy at Warje, shared by the field coordinator</footer>
            </blockquote>
            <div className="lp-gaps">
              <p className="lp-paper-h">What we don’t know yet</p>
              <ul>
                <li>No row at all for Kothrud in March.</li>
                <li>Hadapsar, March: children assessed and children reading at level are blank.</li>
              </ul>
            </div>
          </figure>
        </section>

        {/* ---- last call */}
        <section className="lp-band lp-end" aria-labelledby="lp-end-title">
          <div className="wrap lp-end-in">
            <h2 id="lp-end-title" className="lp-h2">
              Try it with the example first
            </h2>
            <p>The example is ready to go. Press one button and see the report. Then swap in your own chat and sheet.</p>
            <Link className="btn primary big" href="/make">
              Get started
              <Icon name="arrow" />
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
