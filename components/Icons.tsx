import type { ReactNode } from "react";

// Simple stroke icons, drawn to match the hand-ticked notebook look. All are decorative:
// the text next to them carries the meaning.

const PATHS = {
  chat: <path d="M20 11.5a7.5 7.5 0 0 1-10.9 6.7L4 19.5l1.3-4.6A7.5 7.5 0 1 1 20 11.5z" />,
  row: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
      <path d="M3.5 10h17M9.5 10v9.5" />
    </>
  ),
  calc: <path d="M17.5 5h-11l6 7-6 7h11" />,
  copy: (
    <>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15V6a2 2 0 0 1 2-2h8" />
    </>
  ),
  download: <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />,
  pencil: <path d="M4 20h4L19 9l-4-4L4 16v4z" />,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  upload: <path d="M12 16V4M7 9l5-5 5 5M5 20h14" />,
  theme: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" stroke="none" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6L6 18" />,
  tick: <path d="M3.8 13.2c2 1.5 3.6 3.2 5.1 5.3 2.6-5.2 6-9.6 11.3-14" />,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof PATHS;

export function Icon({ name, className = "icon" }: { name: IconName; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {PATHS[name]}
    </svg>
  );
}

/** A page with a red margin line and a blue tick. */
export function Logo() {
  return (
    <svg className="logo" viewBox="0 0 30 30" aria-hidden="true" focusable="false">
      <rect x="5" y="3" width="20" height="24" rx="2.5" className="logo-page" />
      <path d="M10.5 4v22" className="logo-margin" />
      <path d="M13.6 15.6c1.2.9 2.2 1.9 3.1 3.2 1.6-3.2 3.6-5.8 6.1-8.3" className="logo-tick" />
    </svg>
  );
}
