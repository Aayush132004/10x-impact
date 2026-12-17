"use client";

import Link from "next/link";
import { useRef } from "react";
import { Icon } from "./Icons";

const CHAT = "WhatsApp Chat with Animal Helper Team.txt";
const EXCEL = "Animal Helper - Jan-Mar 2026.xlsx";

/**
 * "Download the example files" opens these steps first: a zip is no use to someone who has never
 * opened one, or who does not know which file goes where.
 * onMakePage: the steps are read on the page they talk about, so there is no "go to" link.
 */
export default function ExampleDialog({ onMakePage = false }: { onMakePage?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  return (
    <>
      <button type="button" className="link" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        Download the example files
      </button>

      {/* A click on the dimmed area around the panel lands on the <dialog> element itself. */}
      <dialog
        ref={dialog}
        className="menu example-dialog"
        aria-labelledby="example-title"
        onClick={(e) => e.target === e.currentTarget && close()}
      >
        <div className="menu-in">
          <div className="menu-head">
            <h2 id="example-title">Try it with the example files</h2>
            <button type="button" className="btn icon-only" aria-label="Close" onClick={close}>
              <Icon name="close" />
            </button>
          </div>

          <p className="example-about">
            Made-up data for <strong>Animal Helper</strong>, an imaginary group that helps street animals in Indore: a
            WhatsApp group chat and an Excel sheet for January to March. No real people.
          </p>

          <ol className="example-steps">
            <li>
              <span>Download the zip file.</span>
              <a className="btn primary small" href="/sample/example-files.zip" download>
                <Icon name="download" />
                Download (7 KB)
              </a>
            </li>
            <li>
              <span>
                Open it. On a phone, tap the file and choose <em>Extract</em> or <em>Unzip</em>. On a computer, right-click
                it and choose <em>Extract All</em>.
              </span>
              <span className="example-files">
                Inside are two files: <code>{CHAT}</code> and <code>{EXCEL}</code>.
              </span>
            </li>
            <li>
              {onMakePage ? "On this page" : "On the Make a report page"}, press <strong>Clear and use my own</strong>.
            </li>
            <li>
              Under <strong>WhatsApp chat or field notes</strong>, press <strong>Choose WhatsApp chat file</strong> and pick
              the <code>.txt</code> file.
            </li>
            <li>
              Under <strong>Spreadsheet</strong>, press <strong>Choose Excel file</strong> and pick the <code>.xlsx</code>{" "}
              file.
            </li>
            <li>
              If you like, type <em>Animal Helper</em> as the organisation name. Then press <strong>Make the report</strong>.
            </li>
          </ol>

          <p className="example-tip">
            In a hurry? The same example is already filled in {onMakePage ? "on this page" : "on the Make a report page"}:
            just press <strong>Make the report</strong>.
          </p>

          <div className="example-actions">
            {!onMakePage && (
              <Link className="btn secondary" href="/make">
                Go to Make a report
                <Icon name="arrow" />
              </Link>
            )}
            <button type="button" className="btn ghost" onClick={close}>
              Close
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
