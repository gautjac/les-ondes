import type { Context } from "@netlify/functions";
import { planVibe } from "./lib/curator.ts";

interface Body {
  mood?: string;
  lang?: string;
}

/**
 * Opus "vibe → stations" planner.
 *
 * Opus can take 25–55s, which exceeds Netlify's idle timeout, so we stream
 * NDJSON: write "\n" heartbeats while awaiting Claude, then a final
 * {"result": ...} line. The client reads the stream and parses the last
 * non-empty JSON line.
 */
export default async (req: Request, _context: Context) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "POST only" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const mood = (body.mood ?? "").trim();
  const lang = body.lang ?? "fr";
  if (!mood) {
    return new Response(JSON.stringify({ error: "Décris une ambiance d'abord." }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const beat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode("\n"));
        } catch {
          /* closed */
        }
      }, 4000);
      try {
        const plan = await planVibe(mood, lang);
        controller.enqueue(encoder.encode(JSON.stringify({ result: plan }) + "\n"));
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        controller.enqueue(encoder.encode(JSON.stringify({ error: message }) + "\n"));
      } finally {
        clearInterval(beat);
        controller.close();
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache",
    },
  });
};
