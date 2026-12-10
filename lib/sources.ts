import { XMLParser } from "fast-xml-parser";
import type { SourceRecord } from "./types";

// Source ladder (L4): official/public APIs first. No logins, no LinkedIn, no CAPTCHA-busting.
const UA = "WhyNowEngine/0.1 (research prototype)";

export function cleanHtml(html: string, cap = 8000): string {
  return html
    .replace(/<(script|style|noscript|svg|nav|footer|header|form)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#x2F;/g, "/")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, cap);
}

async function fetchWithTimeout(url: string, ms: number, init: RequestInit = {}) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: ctl.signal, headers: { "User-Agent": UA, ...(init.headers || {}) } });
  } finally {
    clearTimeout(t);
  }
}

/** Retry table: transient errors back off 1s, 2s, 4s (+jitter), then the caller skips the source. */
async function withRetry<T>(fn: () => Promise<T>, tries = 3): Promise<T> {
  let last: unknown;
  for (let i = 0; i < tries; i++) {
    try {
      return await fn();
    } catch (e) {
      last = e;
      if (i < tries - 1) await new Promise((r) => setTimeout(r, 1000 * 2 ** i + Math.random() * 300));
    }
  }
  throw last;
}

export async function fetchPageText(url: string): Promise<string | null> {
  try {
    const res = await fetchWithTimeout(url, 8000);
    if (!res.ok) return null;
    const html = await res.text();
    const title = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? "";
    const meta = /<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)/i.exec(html)?.[1] ?? "";
    return cleanHtml(`${title}. ${meta}. ${html}`, 6000);
  } catch {
    return null;
  }
}

const parser = new XMLParser({ ignoreAttributes: false });

export async function googleNews(query: string, region: "US" | "IN" | "GLOBAL", windowDays: number, limit = 15): Promise<SourceRecord[]> {
  const ed = region === "IN" ? { hl: "en-IN", gl: "IN", ceid: "IN:en" } : { hl: "en-US", gl: "US", ceid: "US:en" };
  const q = `${query} when:${windowDays}d`;
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=${ed.hl}&gl=${ed.gl}&ceid=${ed.ceid}`;
  const xml = await withRetry(async () => {
    const res = await fetchWithTimeout(url, 10000);
    if (res.status === 429 || res.status >= 500) throw new Error(`google_news ${res.status}`);
    if (!res.ok) throw new Error(`google_news ${res.status}`);
    return res.text();
  });
  const doc = parser.parse(xml);
  let items = doc?.rss?.channel?.item ?? [];
  if (!Array.isArray(items)) items = [items];
  return items.slice(0, limit).map((it: Record<string, unknown>, i: number): SourceRecord => {
    const src = it.source as { "#text"?: string } | string | undefined;
    const publisher = typeof src === "string" ? src : src?.["#text"] ?? "";
    const title = String(it.title ?? "");
    return {
      id: `gn:${query}:${i}`,
      source: "google_news",
      publisher,
      title,
      text: cleanHtml(`${title}. ${String(it.description ?? "")}`, 600),
      url: String(it.link ?? ""),
      published_at: new Date(String(it.pubDate ?? "")).toISOString(),
    };
  });
}

export async function hackerNews(query: string, windowDays: number, limit = 12): Promise<SourceRecord[]> {
  if (!query.trim()) return [];
  const since = Math.floor(Date.now() / 1000) - windowDays * 86400;
  const url = `https://hn.algolia.com/api/v1/search_by_date?query=${encodeURIComponent(query)}&tags=(story,comment)&numericFilters=created_at_i>${since}&hitsPerPage=${limit}`;
  const data = await withRetry(async () => {
    const res = await fetchWithTimeout(url, 10000);
    if (!res.ok) throw new Error(`hacker_news ${res.status}`);
    return res.json();
  });
  return (data.hits ?? []).map((h: Record<string, string>): SourceRecord => {
    const title = h.title || h.story_title || "";
    return {
      id: `hn:${h.objectID}`,
      source: "hacker_news",
      publisher: "Hacker News",
      title,
      text: cleanHtml(`${title}. ${h.comment_text || h.story_text || ""}`, 700),
      url: `https://news.ycombinator.com/item?id=${h.objectID}`,
      published_at: new Date(h.created_at).toISOString(),
    };
  });
}

/** Live link check for leads that reach the ranked list. */
export async function checkLink(url: string): Promise<"ok" | "dead" | "timeout"> {
  try {
    const res = await fetchWithTimeout(url, 6000, { redirect: "follow" });
    return res.status < 400 ? "ok" : "dead";
  } catch {
    return "timeout";
  }
}
