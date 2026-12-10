// State object (L6): every field is fixed before a run starts. Stages read and write these, nothing else.

export type SignalType =
  | "hiring"
  | "funding"
  | "leadership"
  | "expansion"
  | "launch"
  | "partnership"
  | "regulatory"
  | "discussion"
  | "pain"; // the prospect's own customers/users publicly complaining about a problem our product fixes

export const SIGNAL_TYPES: SignalType[] = [
  "hiring",
  "funding",
  "leadership",
  "expansion",
  "launch",
  "partnership",
  "regulatory",
  "discussion",
  "pain",
];

export interface Trigger {
  id: string;
  event: string; // what just happened at the company
  signal_type: SignalType;
  news_query: string; // Google News query
  hn_query: string; // Hacker News query ("" to skip)
  half_life_days: number; // how fast the signal goes stale
  strength: number; // 0-1, how strongly it implies need
  why_it_implies_need: string;
  enabled: boolean; // HITL: the SDR can switch a trigger off
}

export interface AntiSignal {
  event: string;
  news_query: string;
}

export interface Plan {
  product_brief: string;
  buyer: string;
  problems: string[];
  icp_summary: string;
  region: "US" | "IN" | "GLOBAL";
  triggers: Trigger[];
  anti_signals: AntiSignal[];
  product_source: "url" | "description" | "url+description";
}

// A raw record exactly as a source API returned it. The model never writes URLs or dates:
// it points at a record by index, and code attaches the URL and date from the record.
export interface SourceRecord {
  id: string;
  source: "google_news" | "hacker_news" | "careers_board";
  publisher: string;
  title: string;
  text: string;
  url: string;
  published_at: string; // ISO
}

export interface Signal {
  trigger_id: string;
  type: SignalType;
  event_summary: string;
  quote: string;
  quote_found: boolean; // HARD check: quote is a substring of the record text
  url: string;
  published_at: string;
  age_days: number;
  source: SourceRecord["source"];
  publisher: string;
  relevance: number; // 0-1, judged by the model
  strength: number; // from the trigger map
  half_life_days: number;
  link_status: "unchecked" | "ok" | "dead" | "timeout";
}

export interface Checker {
  model: string;
  same_family_as_maker: boolean;
  objections: { kind: string; factual: boolean; detail: string }[];
  verdict: "keep" | "demote" | "review";
}

export type LeadStatus = "ranked" | "review" | "rejected";

export interface Lead {
  company: string;
  key: string; // normalised company name (dedupe key)
  signals: Signal[];
  anti_signals: { event: string; quote: string; url: string; published_at: string }[];
  what_they_do: string;
  icp_fit: number; // 0-1
  icp_evidence: string[];
  assumptions: string[];
  missing_fields: string[];
  fetch_count: number; // evidence-loop fetches (cap 2)
  why_now: string;
  why_fit: string;
  outreach_angle: string;
  priority: "act_today" | "this_week" | "watch" | null; // signal-to-action routing, derived in code for ranked leads
  buyer_role: string; // a ROLE to approach (e.g. "Head of Operations"), never a named person (DPDP/GDPR)
  checker: Checker | null;
  score: number; // 0-100, computed in code
  confidence: "high" | "medium" | "low";
  status: LeadStatus;
  reasons: string[]; // why rejected / why in review
}

export interface RunInput {
  product: string; // URL or description
  icp: string;
  window_days: number;
  plan: Plan;
}

export interface RunResult {
  run_id: string;
  started_at: string;
  finished_at: string;
  input: { product: string; icp: string; window_days: number };
  plan: Plan;
  leads: Lead[];
  sources_status: Record<string, string>;
  records_scanned: number;
  cost_usd: number;
  llm_calls: number;
  status: "done" | "capped" | "failed";
  notes: string[];
}

export type RunEvent =
  | { type: "stage"; stage: string; msg: string }
  | { type: "cost"; usd: number; calls: number }
  | { type: "result"; result: RunResult }
  | { type: "error"; msg: string };
