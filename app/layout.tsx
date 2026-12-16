import type { Metadata, Viewport } from "next";
import { Kalam, Literata, Mukta } from "next/font/google";
import { PREFS_SCRIPT } from "@/lib/prefs";
import "./globals.css";

// Mukta (Ek Type, India) for the interface; it also covers Devanagari, which loads only if the
// page shows Hindi or Marathi. Literata for the report itself, Kalam for the teacher's red-pen marks.
const ui = Mukta({ variable: "--font-ui", subsets: ["latin"], weight: ["400", "500", "600", "700", "800"] });
const doc = Literata({ variable: "--font-doc", subsets: ["latin"], style: ["normal", "italic"] });
const hand = Kalam({ variable: "--font-hand", subsets: ["latin"], weight: "700", preload: false });

export const metadata: Metadata = {
  title: "Field notes to report",
  description:
    "Paste WhatsApp updates and a spreadsheet, get an honest one-page programme update. Every number is checked against your own data, and gaps are shown, not hidden.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-theme="paper" className={`${ui.variable} ${doc.variable} ${hand.variable}`} suppressHydrationWarning>
      <head>
        {/* Applies the saved theme and text size before the first paint. See lib/prefs.ts. */}
        <script dangerouslySetInnerHTML={{ __html: PREFS_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
