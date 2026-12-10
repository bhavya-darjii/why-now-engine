import type { Lead, Signal, SignalType } from "./types";

// Deterministic scoring (L7: "run it twice, same verdict"). Pure: the browser re-runs it
// when the SDR toggles signal types, which is how the stacking re-rank works.

export function decay(s: Signal): number {
  return Math.pow(0.5, s.age_days / Math.max(1, s.half_life_days));
}

export function signalPoints(s: Signal): number {
  return s.strength * s.relevance * decay(s);
}

export interface ScoreBreakdown {
  intent: number;
  distinctTypes: number;
  stackBonus: number;
  squashed: number;
  fitFactor: number;
  score: number;
  usedSignals: Signal[];
}

export function scoreLead(lead: Pick<Lead, "signals" | "icp_fit">, enabledTypes?: Set<SignalType>): ScoreBreakdown {
  const used = lead.signals.filter((s) => s.quote_found && s.link_status !== "dead" && (!enabledTypes || enabledTypes.has(s.type)));
  const raw = used.reduce((a, s) => a + signalPoints(s), 0);
  const distinctTypes = new Set(used.map((s) => s.type)).size;
  const stackBonus = distinctTypes > 1 ? 1 + 0.25 * (distinctTypes - 1) : 1; // multi-signal stacking
  const intent = raw * stackBonus;
  const squashed = 1 - Math.exp(-intent / 0.6);
  const fitFactor = 0.3 + 0.7 * Math.max(0, Math.min(1, lead.icp_fit));
  const score = Math.round(100 * fitFactor * squashed);
  return { intent, distinctTypes, stackBonus, squashed, fitFactor, score, usedSignals: used };
}

export function confidenceOf(lead: Pick<Lead, "signals" | "icp_fit" | "assumptions">): Lead["confidence"] {
  const verified = lead.signals.filter((s) => s.quote_found && s.link_status !== "dead");
  const types = new Set(verified.map((s) => s.type)).size;
  const sources = new Set(verified.map((s) => s.source)).size;
  if (verified.length >= 2 && (types >= 2 || sources >= 2) && lead.icp_fit >= 0.6) return "high";
  if (verified.length >= 1 && lead.icp_fit >= 0.5) return "medium";
  return "low";
}

export const RANK_THRESHOLD = 25; // below this a lead is too weak to recommend
