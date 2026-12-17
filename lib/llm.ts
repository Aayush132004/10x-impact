// One OpenAI-compatible call, tried against each configured key and provider in turn.
// Keys live only in server environment variables — never sent to the browser.

type Attempt = { name: string; url: string; key: string; model: string; options: Record<string, unknown> };

/** One variable can hold several keys, separated by commas. */
const keyList = (value: string | undefined) =>
  (value ?? "")
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean);

/** Start at a random key so requests are shared out; the others are tried in turn when one is busy. */
function rotate<T>(list: T[]): T[] {
  const start = Math.floor(Math.random() * list.length);
  return [...list.slice(start), ...list.slice(0, start)];
}

function attempts(): Attempt[] {
  const groqModel = process.env.GROQ_MODEL || "openai/gpt-oss-120b";
  const groq = rotate(keyList(process.env.GROQ_API_KEY)).map((key) => ({
    name: "Groq",
    url: "https://api.groq.com/openai/v1/chat/completions",
    key,
    model: groqModel,
    options: {
      response_format: { type: "json_object" },
      // gpt-oss models think before they answer. "low" keeps one report (about 5,000 tokens)
      // inside a free key's 8,000 tokens a minute, and answers in a few seconds.
      ...(groqModel.startsWith("openai/gpt-oss") ? { reasoning_effort: "low" } : {}),
    },
  }));
  // Optional fallback. Its free models change often, so the model must be named as well.
  const openRouterModel = process.env.OPENROUTER_MODEL;
  const openRouter = openRouterModel
    ? rotate(keyList(process.env.OPENROUTER_API_KEY)).map((key) => ({
        name: "OpenRouter",
        url: "https://openrouter.ai/api/v1/chat/completions",
        key,
        model: openRouterModel,
        options: {},
      }))
    : [];
  return [...groq, ...openRouter];
}

export async function generateJson(system: string, user: string): Promise<{ data: unknown; provider: string }> {
  const errors: string[] = [];
  const deadline = Date.now() + 50_000; // the API route may run for 60 s at most
  for (const a of attempts()) {
    const timeLeft = deadline - Date.now();
    if (timeLeft < 5_000) break;
    try {
      const res = await fetch(a.url, {
        method: "POST",
        headers: { Authorization: `Bearer ${a.key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: a.model,
          temperature: 0, // reading facts, not writing: the same messages should give the same facts
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
          ...a.options,
        }),
        signal: AbortSignal.timeout(Math.min(45_000, timeLeft)),
      });
      if (!res.ok) {
        errors.push(`${a.name} ${res.status}`);
        continue; // 429 (this key is at its limit) or any other error → try the next key or provider
      }
      const body = await res.json();
      const text: string = body?.choices?.[0]?.message?.content ?? "";
      return { data: extractJson(text), provider: a.name };
    } catch (e) {
      errors.push(`${a.name}: ${e instanceof Error ? e.message : "failed"}`);
    }
  }
  throw new Error(errors.length ? errors.join("; ") : "No AI provider configured");
}

function extractJson(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("Model did not return JSON");
  return JSON.parse(text.slice(start, end + 1));
}
