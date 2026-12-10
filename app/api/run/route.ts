import { runPipeline, guardInput } from "@/lib/pipeline";
import { writeLedger } from "@/lib/ledger";
import type { RunEvent, RunInput } from "@/lib/types";

export const maxDuration = 300;

// Streams newline-delimited JSON events so the UI can show each stage live.
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as RunInput | null;
  const bad = !body?.plan ? "Approve a trigger map first." : guardInput(body.product ?? "", body.icp ?? "");
  if (bad) return new Response(JSON.stringify({ type: "error", msg: bad }) + "\n", { status: 400 });

  const input: RunInput = {
    ...body!,
    window_days: Math.max(7, Math.min(180, Number(body!.window_days) || 90)),
  };

  const stream = new ReadableStream({
    async start(controller) {
      const enc = new TextEncoder();
      const emit = (e: RunEvent) => controller.enqueue(enc.encode(JSON.stringify(e) + "\n"));
      try {
        const result = await runPipeline(input, emit);
        await writeLedger(result);
        emit({ type: "result", result });
      } catch (e) {
        emit({ type: "error", msg: (e as Error).message });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store" } });
}
