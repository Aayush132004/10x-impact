"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { THEMES, applyPrefs, readPrefs, savePrefs, type Prefs, type TextSize } from "@/lib/prefs";
import { Icon } from "./Icons";

const SIZES: { id: TextSize; name: string }[] = [
  { id: "normal", name: "Normal" },
  { id: "large", name: "Large" },
];

export default function DisplayMenu() {
  const dialog = useRef<HTMLDialogElement>(null);
  // Read only when the panel opens, so the server HTML and the first browser render match.
  const [prefs, setPrefs] = useState<Prefs | null>(null);

  // The inline script in layout.tsx applies the saved choice before the first paint. In development,
  // React's Strict Mode remount clears it from <html>, so apply it again. A no-op in production.
  useLayoutEffect(() => {
    applyPrefs(readPrefs());
  }, []);

  function open() {
    const current = readPrefs();
    setPrefs(current);
    dialog.current?.showModal();
    dialog.current?.querySelector<HTMLInputElement>(`input[name="theme"][value="${current.theme}"]`)?.focus();
  }

  function change(next: Prefs) {
    setPrefs(next);
    applyPrefs(next);
    savePrefs(next);
  }

  const close = () => dialog.current?.close();

  return (
    <>
      <button type="button" className="btn quiet menu-btn" aria-haspopup="dialog" onClick={open}>
        <Icon name="theme" />
        <span className="menu-label">Theme and text size</span>
      </button>

      {/* A click on the dimmed area around the panel lands on the <dialog> element itself. */}
      <dialog ref={dialog} className="menu" aria-labelledby="menu-title" onClick={(e) => e.target === e.currentTarget && close()}>
        <div className="menu-in">
          <div className="menu-head">
            <h2 id="menu-title">Theme and text size</h2>
            <button type="button" className="btn icon-only" aria-label="Close" onClick={close}>
              <Icon name="close" />
            </button>
          </div>

          <fieldset>
            <legend>Theme</legend>
            <div className="opts">
              {THEMES.map((t) => (
                <label key={t.id} className="opt">
                  <span className="swatch" data-for={t.id} aria-hidden="true">
                    <Icon name="tick" className="swatch-tick" />
                  </span>
                  <span className="opt-text">
                    <span className="opt-name">{t.name}</span>
                    <span className="opt-hint">{t.hint}</span>
                  </span>
                  <input
                    type="radio"
                    name="theme"
                    value={t.id}
                    checked={prefs?.theme === t.id}
                    onChange={() => prefs && change({ ...prefs, theme: t.id })}
                  />
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend>Text size</legend>
            <div className="sizes">
              {SIZES.map((s) => (
                <label key={s.id} className="opt size" data-for={s.id}>
                  <input
                    type="radio"
                    name="size"
                    value={s.id}
                    checked={prefs?.size === s.id}
                    onChange={() => prefs && change({ ...prefs, size: s.id })}
                  />
                  <span className="opt-name">{s.name}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <p className="menu-note">Your choice is saved on this device. The report you share looks the same in every theme.</p>
        </div>
      </dialog>
    </>
  );
}
