export interface VibePlan {
  read: string;
  queries: string[];
  tags: string[];
  countries: string[];
}

/**
 * Call the Opus vibe planner. Reads the NDJSON keepalive stream and returns the
 * last non-empty JSON line's `result`. Throws on `error` or transport failure.
 */
export async function planVibe(mood: string, lang = "fr"): Promise<VibePlan> {
  const res = await fetch("/api/vibe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mood, lang }),
  });

  if (!res.ok && res.headers.get("content-type")?.includes("application/json")) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || `Erreur ${res.status}`);
  }
  if (!res.body) throw new Error("Pas de réponse du curateur.");

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let last: { result?: VibePlan; error?: string } | null = null;

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      const t = line.trim();
      if (!t) continue;
      try {
        last = JSON.parse(t);
      } catch {
        /* heartbeat / partial */
      }
    }
  }
  const tail = buffer.trim();
  if (tail) {
    try {
      last = JSON.parse(tail);
    } catch {
      /* ignore */
    }
  }

  if (!last) throw new Error("Réponse vide du curateur.");
  if (last.error) throw new Error(last.error);
  if (!last.result) throw new Error("Le curateur n'a rien trouvé.");
  return last.result;
}
