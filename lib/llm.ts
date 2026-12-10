import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";

// Rent, per step (L10): the strongest model for judgment, a cheap model for mechanical extraction.
export const MODEL_JUDGE = process.env.WHYNOW_MODEL_JUDGE || "claude-opus-5-5";
export const MODEL_FAST = process.env.WHYNOW_MODEL_FAST || "claude-haiku-5-5";

// $ per 1M tokens (input, output). Used for the live cost meter only.
const PRICES: Record<string, [number, number]> = {
  "claude-opus-5-5": [4, 20],
  "claude-sonnet-5-5": [2, 10],
  "claude-haiku-5-5": [0.1, 0.5],
};

let _client: Anthropic | null = null;
function client() {
  if (!_client) {
    if (!process.env.ANTHROPIC_API_KEY) {
      throw new Error("ANTHROPIC_API_KEY is missing. Add it to whynow/.env.local (local) or Vercel env vars (prod).");
    }
    _client = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
      // Explicit base URL so a stray ANTHROPIC_BASE_URL in the shell can't redirect calls.
      baseURL: process.env.WHYNOW_ANTHROPIC_BASE_URL || "https://api.anthropic.com",
      // Finding 6: bound one stuck call well under Vercel's 300s maxDuration (55s × 3 attempts max).
      maxRetries: 2, // retry table: transient 429/5xx back off inside the SDK
      timeout: 55_000,
    });
  }
  return _client;
}

export class BudgetExceeded extends Error {}

// Kill switch (L8): a hard spend cap per run, checked before every call.
export class Meter {
  usd = 0;
  calls = 0;
  constructor(public capUsd: number, private onChange?: (usd: number, calls: number) => void) {}
  check() {
    if (this.usd >= this.capUsd) throw new BudgetExceeded(`Spend cap of $${this.capUsd.toFixed(2)} reached`);
  }
  add(model: string, usage: { input_tokens: number; output_tokens: number }) {
    const base = Object.keys(PRICES).find((k) => model.startsWith(k)) ?? MODEL_JUDGE;
    const [pi, po] = PRICES[base] ?? [4, 20];
    this.usd += (usage.input_tokens * pi + usage.output_tokens * po) / 1_000_000;
    this.calls += 1;
    this.onChange?.(this.usd, this.calls);
  }
}

export class ModelRefused extends Error {}

/** One structured call. Returns the parsed object or throws. */
export async function structured<S extends z.ZodType>(opts: {
  model: string;
  system: string;
  user: string;
  schema: S;
  meter: Meter;
  effort?: "low" | "medium" | "high";
  maxTokens?: number;
}): Promise<z.infer<S>> {
  opts.meter.check();
  const isOpusTier = opts.model.startsWith("claude-opus-5-5") || opts.model.startsWith("claude-sonnet-5-5");
  const res = await client().beta.messages.parse({
    model: opts.model,
    max_tokens: opts.maxTokens ?? 16000,
    // Server-side refusal fallback: if the model declines, the API re-runs on a fallback model.
    ...(isOpusTier ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
    output_config: { effort: opts.effort ?? "medium", format: betaZodOutputFormat(opts.schema) },
    system: opts.system,
    messages: [{ role: "user", content: opts.user }],
  });
  opts.meter.add(res.model, res.usage);
  if (res.stop_reason === "refusal") throw new ModelRefused("Model declined this request");
  if (res.parsed_output == null) throw new Error(`No structured output (stop_reason=${res.stop_reason})`);
  return res.parsed_output as z.infer<S>;
}
