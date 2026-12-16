import { afterEach, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { generateJson } from "../lib/llm";

// No network here: fetch is replaced by a fake AI service.
const realFetch = globalThis.fetch;
const VARS = ["GROQ_API_KEY", "GROQ_MODEL", "OPENROUTER_API_KEY", "OPENROUTER_MODEL"] as const;
const savedEnv = Object.fromEntries(VARS.map((v) => [v, process.env[v]]));

beforeEach(() => VARS.forEach((v) => delete process.env[v]));
afterEach(() => {
  globalThis.fetch = realFetch;
  for (const v of VARS) {
    const value = savedEnv[v];
    if (value === undefined) delete process.env[v];
    else process.env[v] = value;
  }
});

/** Answers 429 for busy keys and a tiny JSON report otherwise. Records each call. */
function fakeService(busy: string[]) {
  const calls: { key: string; body: Record<string, unknown> }[] = [];
  globalThis.fetch = (async (_url: string | URL | Request, init?: RequestInit) => {
    const key = (init?.headers as Record<string, string>).Authorization.replace("Bearer ", "");
    calls.push({ key, body: JSON.parse(String(init?.body)) });
    if (busy.includes(key)) return new Response("{}", { status: 429 });
    return Response.json({ choices: [{ message: { content: '{"title":"ok"}' } }] });
  }) as typeof fetch;
  return calls;
}

test("with several Groq keys, a busy key is skipped and the next one is used", async () => {
  process.env.GROQ_API_KEY = "key-a, key-b ,key-c";
  const calls = fakeService(["key-a", "key-b"]);
  const out = await generateJson("system", "user");
  assert.deepEqual(out, { data: { title: "ok" }, provider: "Groq" });
  assert.equal(calls.at(-1)!.key, "key-c");
  assert.equal(new Set(calls.map((c) => c.key)).size, calls.length, "no key is tried twice");
});

test("when every key is busy, each is tried once and the error says so", async () => {
  process.env.GROQ_API_KEY = "key-a,key-b,key-c";
  const calls = fakeService(["key-a", "key-b", "key-c"]);
  await assert.rejects(generateJson("system", "user"), /^Error: Groq 429; Groq 429; Groq 429$/);
  assert.equal(calls.length, 3);
});

test("the default model is one Groq still serves, asked for JSON with low reasoning", async () => {
  process.env.GROQ_API_KEY = "key-a";
  const calls = fakeService([]);
  await generateJson("system", "user");
  assert.equal(calls[0].body.model, "openai/gpt-oss-120b");
  assert.equal(calls[0].body.reasoning_effort, "low");
  assert.deepEqual(calls[0].body.response_format, { type: "json_object" });
});

test("OpenRouter is skipped unless its model is named, and no key at all is reported clearly", async () => {
  process.env.OPENROUTER_API_KEY = "or-key";
  const calls = fakeService([]);
  await assert.rejects(generateJson("system", "user"), /No AI provider configured/);
  assert.equal(calls.length, 0);
});
