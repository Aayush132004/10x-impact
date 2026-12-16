"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useLang } from "@/lib/i18n";
import { THEMES, applyPrefs, readPrefs, savePrefs, type Prefs, type TextSize } from "@/lib/prefs";
import { Icon } from "./Icons";

const SIZES: { id: TextSize; en: string; hi: string }[] = [
  { id: "normal", en: "Normal", hi: "सामान्य" },
  { id: "large", en: "Large", hi: "बड़ा" },
];

export default function DisplayMenu() {
  const { lang, t } = useLang();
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
  const hi = lang === "hi";

  return (
    <>
      <button type="button" className="btn quiet menu-btn" aria-haspopup="dialog" onClick={open}>
        <Icon name="theme" />
        <span className="menu-label">{t.display}</span>
      </button>

      {/* A click on the dimmed area around the panel lands on the <dialog> element itself. */}
      <dialog ref={dialog} className="menu" aria-labelledby="menu-title" onClick={(e) => e.target === e.currentTarget && close()}>
        <div className="menu-in">
          <div className="menu-head">
            <h2 id="menu-title">{t.display}</h2>
            <button type="button" className="btn icon-only" aria-label={hi ? "बंद करें" : "Close"} onClick={close}>
              <Icon name="close" />
            </button>
          </div>

          <fieldset>
            <legend>{hi ? "रंग" : "Colours"}</legend>
            <div className="opts">
              {THEMES.map((th) => (
                <label key={th.id} className="opt">
                  <span className="swatch" data-for={th.id} aria-hidden="true" />
                  <span className="opt-text">
                    <span className="opt-name">{th[lang][0]}</span>
                    <span className="opt-hint">{th[lang][1]}</span>
                  </span>
                  <input
                    type="radio"
                    name="theme"
                    value={th.id}
                    checked={prefs?.theme === th.id}
                    onChange={() => prefs && change({ ...prefs, theme: th.id })}
                  />
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend>{hi ? "अक्षर का आकार" : "Text size"}</legend>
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
                  <span className="opt-name">{s[lang]}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <p className="menu-note">
            {hi
              ? "आपकी पसंद इसी डिवाइस पर सेव रहती है। PDF हमेशा काग़ज़ वाले रंगों में बनती है।"
              : "Saved on this device. The PDF always uses the Paper colours."}
          </p>
        </div>
      </dialog>
    </>
  );
}
