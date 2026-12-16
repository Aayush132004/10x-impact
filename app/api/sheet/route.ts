import { MAX_CHARS } from "@/lib/build";
import { googleCsvUrl } from "@/lib/files";

// Google Sheets cannot be read from the browser directly (no CORS), so this route fetches the sheet's CSV export.
// It only ever fetches docs.google.com addresses built by googleCsvUrl, never a URL taken as-is from the user.
const NOT_SHARED =
  "We could not open that sheet. In Google Sheets, click Share and set it to “Anyone with the link can view”, then paste the link again. Or download it as Excel and choose that file.";

export async function POST(req: Request) {
  let link = "";
  try {
    const body = (await req.json()) as { link?: unknown };
    link = typeof body.link === "string" ? body.link : "";
  } catch {
    return fail("Something went wrong. Please try again.", 400);
  }
  const url = googleCsvUrl(link);
  if (!url) return fail("That does not look like a Google Sheets link. It should start with https://docs.google.com/spreadsheets/", 400);

  let res: Response;
  try {
    res = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(15_000) });
  } catch {
    return fail("Google Sheets did not answer. Please try again, or download the sheet as Excel.", 502);
  }
  // A private sheet redirects to a Google sign-in page (HTML), not CSV.
  const type = res.headers.get("content-type") ?? "";
  const host = new URL(res.url).hostname;
  const fromGoogle = host.endsWith(".google.com") || host.endsWith(".googleusercontent.com");
  if (!res.ok || !type.includes("text/csv") || !fromGoogle) return fail(NOT_SHARED, 403);

  const text = (await res.text()).trim();
  if (!text) return fail("That sheet is empty.", 422);
  if (text.length > MAX_CHARS) return fail("That sheet is very big. Please keep one month or one quarter in it, then try again.", 413);
  return Response.json({ csv: text });
}

const fail = (error: string, status: number) => Response.json({ error }, { status });
