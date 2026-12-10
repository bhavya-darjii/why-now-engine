import { NextResponse } from "next/server";
import { buildPlan, CAPS, guardInput } from "@/lib/pipeline";
import { Meter } from "@/lib/llm";

export const maxDuration = 120;

export async function POST(req: Request) {
  const { product = "", icp = "" } = await req.json().catch(() => ({}));
  const bad = guardInput(String(product), String(icp));
  if (bad) return NextResponse.json({ error: bad }, { status: 400 });
  const meter = new Meter(CAPS.costUsd);
  try {
    const plan = await buildPlan(String(product), String(icp), meter);
    return NextResponse.json({ plan, cost_usd: meter.usd });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
