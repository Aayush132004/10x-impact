import Link from "next/link";
import DisplayMenu from "@/components/DisplayMenu";
import { Icon } from "@/components/Icons";
import { t } from "@/lib/strings";

// The landing page. The report shown on it is taken word for word from the saved example report
// (data/sample-report.json), which the app made from the made-up example data.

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
        {/* ---- the promise */}
        <section className="wrap lp-hero" aria-labelledby="lp-title">
          <div className="lp-hero-text">
            <h1 id="lp-title">From a busy WhatsApp group to a report your funders will read.</h1>
            <p className="lp-lede">
              Add your team’s WhatsApp chat and your Excel sheet. In under a minute you get a clear one-page programme update,
              written in plain English, ready to share.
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
            <p className="lp-small">No sign-up. Try it first with our example data.</p>
          </div>

          <figure className="lp-made" aria-label="An example: two files in, one report out">
            <div className="lp-inputs" aria-hidden="true">
              <span className="lp-file">
                <Icon name="file" />
                WhatsApp chat
              </span>
              <span className="lp-plus">+</span>
              <span className="lp-file">
                <Icon name="file" />
                Excel sheet
              </span>
            </div>
            <div className="lp-paper">
              <p className="lp-paper-title">After-school reading clubs, Pune</p>
              <p className="lp-paper-period">Programme update · January–March 2026</p>
              <p className="lp-paper-h">What we did</p>
              <p>
                Library boxes with 60 new books each reached Kondhwa and Pimpri, and Warje held a parents’ meeting attended
                by 14 parents.<sup className="lp-fn">1</sup>
              </p>
              <p className="lp-paper-h">Who we reached</p>
              <p>
                Word is spreading: Hadapsar reports 4 new children from the settlement near the canal, and Warje’s room is now
                crowded.<sup className="lp-fn">2</sup>
              </p>
              <p className="lp-paper-h">Voices from the field</p>
              <blockquote className="lp-quote">
                “didi ab main akhbaar padh leta hoon” <span>(I can read the newspaper now)</span>
              </blockquote>
              <p className="lp-paper-h">Questions worth asking</p>
              <p>Can we put a back-up volunteer in place for each centre?</p>
            </div>
            <figcaption>Part of the example report. The example data is made up.</figcaption>
          </figure>
        </section>

        {/* ---- the problem */}
        <section className="lp-band" aria-labelledby="lp-problem">
          <div className="wrap">
            <h2 id="lp-problem" className="lp-h2">
              Writing the report is the hardest part of the work
            </h2>
            <div className="lp-problems">
              <article>
                <h3>Updates are everywhere</h3>
                <p>
                  Your team shares wins, problems and stories in the WhatsApp group every day. By the end of a quarter it
                  can run to hundreds of messages.
                </p>
              </article>
              <article>
                <h3>Someone loses days to it</h3>
                <p>
                  Before every funder report, someone scrolls back through the chat, copies figures from the sheet and
                  stitches it all into a document.
                </p>
              </article>
              <article>
                <h3>The best stories get lost</h3>
                <p>
                  A child reading her first full page, a parents’ meeting that went well. These moments are what funders
                  remember, and they are the first to be left out.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* ---- how it works */}
        <section className="wrap lp-how" aria-labelledby="lp-how">
          <h2 id="lp-how" className="lp-h2">
            How it works
          </h2>
          <ol className="lp-steps">
            <li>
              <h3>Add your files</h3>
              <p>
                The chat file WhatsApp exports for you, and your Excel file or a Google Sheet link. No templates, no new
                forms.
              </p>
            </li>
            <li>
              <h3>Get your report</h3>
              <p>
                In under a minute you have one page: what you did, who you reached, what changed, voices from the field and
                questions worth asking.
              </p>
            </li>
            <li>
              <h3>Share it</h3>
              <p>Copy it straight into WhatsApp, or save it as a PDF for your funder.</p>
            </li>
          </ol>
        </section>

        {/* ---- why teams can trust it */}
        <section className="lp-band" aria-labelledby="lp-why">
          <div className="wrap">
            <h2 id="lp-why" className="lp-h2">
              Made for small teams
            </h2>
            <ul className="lp-features">
              <li>
                <h3>Your team’s own words</h3>
                <p>Stories and quotes come straight from your chat, even when it is in Hinglish.</p>
              </li>
              <li>
                <h3>Every line has a source</h3>
                <p>Tap a small number in the report to see the message or row it came from.</p>
              </li>
              <li>
                <h3>Works on a phone</h3>
                <p>Large text and high-contrast settings for reading on the go or outdoors.</p>
              </li>
              <li>
                <h3>Nothing kept</h3>
                <p>Your data is not saved by this site. It is sent once to an AI service to write the report.</p>
              </li>
            </ul>
          </div>
        </section>

        {/* ---- last call */}
        <section className="wrap lp-end" aria-labelledby="lp-end-title">
          <h2 id="lp-end-title" className="lp-h2">
            See your first report in a minute
          </h2>
          <p>The example is ready to go. Press one button and see the report. Then add your own chat and sheet.</p>
          <Link className="btn primary big" href="/make">
            Get started
            <Icon name="arrow" />
          </Link>
        </section>
      </main>
    </div>
  );
}
