import type { Source } from "./types";

// Matches the common WhatsApp export shapes:
//   [06/01/26, 9:05 am] Name: text
//   06/01/2026, 09:05 - Name: text
const LINE =
  /^\[?(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4}),?\s+(\d{1,2}[:.]\d{2}(?:[:.]\d{2})?(?:\s?[ap]\.?m\.?)?)\]?\s*[-–]?\s*([^:]{1,60}):\s?(.*)$/i;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

type ChatMessage = { date: string; who: string; text: string };

/** WhatsApp lines only. Dates are read as day/month (Indian format). */
function readChat(raw: string): ChatMessage[] {
  const out: ChatMessage[] = [];
  for (const line of raw.replace(/\r/g, "").split("\n")) {
    const m = line.match(LINE);
    if (m) {
      const [, d, mo, , , who, msg] = m;
      out.push({ date: `${Number(d)} ${MONTHS[Number(mo) - 1] ?? mo}`, who: who.trim(), text: msg.trim() });
    } else if (out.length && line.trim()) {
      // continuation of a multi-line WhatsApp message
      out[out.length - 1].text += "\n" + line.trim();
    }
  }
  return out;
}

/** Free-form field notes: one note per paragraph or bullet. */
const paragraphs = (raw: string) =>
  raw
    .replace(/\r/g, "")
    .split(/\n\s*\n|\n(?=\s*[-•*]\s)/)
    .map((p) => p.trim())
    .filter(Boolean);

/**
 * Turn pasted chat / field notes into numbered sources (W1, W2 …).
 * If nothing looks like a WhatsApp line, each paragraph becomes one note.
 */
export function parseNotes(raw: string): Source[] {
  const chat = readChat(raw);
  if (chat.length)
    return chat.map((m, i) => ({ id: `W${i + 1}`, kind: "message" as const, label: `WhatsApp · ${m.date} · ${m.who}`, text: m.text }));
  return paragraphs(raw).map((text, i) => ({ id: `W${i + 1}`, kind: "message" as const, label: `Field note ${i + 1}`, text }));
}

export type NotesSummary =
  | { kind: "chat"; count: number; people: number; from: string; to: string }
  | { kind: "notes"; count: number };

/** What the page tells the user it found, e.g. "24 messages from 5 people, 6 Jan to 31 Mar". */
export function summariseNotes(raw: string): NotesSummary {
  const chat = readChat(raw);
  if (!chat.length) return { kind: "notes", count: paragraphs(raw).length };
  return {
    kind: "chat",
    count: chat.length,
    people: new Set(chat.map((m) => m.who)).size,
    from: chat[0].date,
    to: chat[chat.length - 1].date,
  };
}
