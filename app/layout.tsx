import type { Metadata, Viewport } from "next";
import { Literata, Mukta } from "next/font/google";
import { PREFS_SCRIPT } from "@/lib/prefs";
import "./globals.css";

// Mukta (Ek Type, India) for the interface and for Hindi reports: it covers Devanagari, which is
// downloaded only when the page shows Hindi. Literata for English reports.
const ui = Mukta({ variable: "--font-ui", subsets: ["latin", "devanagari"], weight: ["400", "500", "600", "700"] });
const doc = Literata({ variable: "--font-doc", subsets: ["latin"], style: ["normal", "italic"] });

export const metadata: Metadata = {
  title: "Field notes to report",
  description:
    "Add your team's WhatsApp chat and Excel sheet, get an honest one-page programme update. Numbers come only from your data, and gaps are listed, not hidden.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-theme="paper" className={`${ui.variable} ${doc.variable}`} suppressHydrationWarning>
      <head>
        {/* Applies the saved theme, text size and language before the first paint. See lib/prefs.ts. */}
        <script dangerouslySetInnerHTML={{ __html: PREFS_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
