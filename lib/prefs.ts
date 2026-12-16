// Display preferences: theme and text size. Saved on this device only.

export const THEMES = [
  { id: "paper", en: ["Paper", "For everyday use"], hi: ["काग़ज़", "रोज़ के लिए"] },
  { id: "night", en: ["Night", "Easier on the eyes after dark"], hi: ["रात", "अँधेरे में आँखों को आराम"] },
  { id: "sunlight", en: ["Sunlight", "Strongest contrast, for reading outdoors"], hi: ["धूप", "सबसे गहरा, बाहर धूप में पढ़ने के लिए"] },
] as const;

export type Theme = (typeof THEMES)[number]["id"];
export type TextSize = "normal" | "large";
export type Prefs = { theme: Theme; size: TextSize };

const THEME_KEY = "fnr-theme";
const SIZE_KEY = "fnr-size";

const isTheme = (t: string | null): t is Theme => THEMES.some((x) => x.id === t);

/** The saved choice, or Night/Paper to match the device when nothing is saved yet. */
export function readPrefs(): Prefs {
  try {
    const t = localStorage.getItem(THEME_KEY);
    const theme = isTheme(t) ? t : matchMedia("(prefers-color-scheme: dark)").matches ? "night" : "paper";
    return { theme, size: localStorage.getItem(SIZE_KEY) === "large" ? "large" : "normal" };
  } catch {
    return { theme: "paper", size: "normal" };
  }
}

export function applyPrefs({ theme, size }: Prefs) {
  const html = document.documentElement;
  html.setAttribute("data-theme", theme);
  if (size === "large") html.setAttribute("data-size", "large");
  else html.removeAttribute("data-size");
}

export function savePrefs({ theme, size }: Prefs) {
  try {
    localStorage.setItem(THEME_KEY, theme);
    localStorage.setItem(SIZE_KEY, size);
  } catch {
    // Private mode or storage blocked: the choice still applies until the page is closed.
  }
}

/**
 * readPrefs + applyPrefs as a string, for an inline <script> in <head>. It runs while the
 * HTML is parsed, so the page never paints in the wrong theme first.
 */
export const PREFS_SCRIPT = `(function(){try{var h=document.documentElement,t=localStorage.getItem("${THEME_KEY}");if(!/^(${THEMES.map((x) => x.id).join("|")})$/.test(t||""))t=matchMedia("(prefers-color-scheme: dark)").matches?"night":"paper";h.setAttribute("data-theme",t);if(localStorage.getItem("${SIZE_KEY}")==="large")h.setAttribute("data-size","large");if(localStorage.getItem("fnr-lang")==="hi")h.lang="hi"}catch(e){}})()`;
