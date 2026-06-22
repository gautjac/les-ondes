import Anthropic from "@anthropic-ai/sdk";

const apiKey = process.env.CLAUDE_API_KEY;
const client = new Anthropic({
  apiKey: apiKey ?? "",
  baseURL: "https://api.anthropic.com",
});

const MODEL = "claude-opus-4-8";

export interface VibePlan {
  /** A short, warm one-line read of the mood, in the user's language. */
  read: string;
  /** Ordered search queries to run against Radio-Browser (name OR tag). */
  queries: string[];
  /** Tag slugs worth trying directly (lowercase, e.g. "jazz", "ambient"). */
  tags: string[];
  /** ISO 3166-1 alpha-2 country codes if the mood implies a place (may be empty). */
  countries: string[];
}

const TOOL = {
  name: "stations_plan",
  description: "Return a plan of radio searches that match the described mood.",
  input_schema: {
    type: "object" as const,
    properties: {
      read: { type: "string", description: "One warm sentence reading the mood, in the user's language." },
      queries: {
        type: "array",
        items: { type: "string" },
        description: "2–5 free-text queries to search station names and tags.",
      },
      tags: {
        type: "array",
        items: { type: "string" },
        description: "Lowercase Radio-Browser tag slugs, e.g. jazz, ambient, chanson.",
      },
      countries: {
        type: "array",
        items: { type: "string" },
        description: "ISO 3166-1 alpha-2 country codes if a place is implied, else empty.",
      },
    },
    required: ["read", "queries", "tags", "countries"],
  },
};

export async function planVibe(mood: string, lang: string): Promise<VibePlan> {
  if (!apiKey) throw new Error("Server missing CLAUDE_API_KEY");

  const msg = await client.messages.create({
    model: MODEL,
    max_tokens: 800,
    tools: [TOOL],
    tool_choice: { type: "tool", name: "stations_plan" },
    system:
      "Tu es le curateur des ondes pour « Les Ondes », un poste de radio internet. " +
      "On te donne une ambiance décrite par l'usager. Tu traduis cette ambiance en requêtes " +
      "concrètes pour l'API Radio-Browser : des mots-clés de noms/genres, des tags slugs en " +
      "minuscules, et des codes pays ISO si un lieu est évoqué (ex. Acadie/Québec → CA, " +
      "Sénégal → SN). Sois précis et varié : mélange genre, époque et lieu. " +
      `Réponds dans la langue de l'usager (langue détectée : ${lang}). ` +
      "N'invente jamais de tags exotiques : reste sur des genres réels et courants.",
    messages: [{ role: "user", content: mood }],
  });

  const block = msg.content.find((b) => b.type === "tool_use");
  if (!block || block.type !== "tool_use") {
    throw new Error("No plan returned");
  }
  const data = block.input as Partial<VibePlan>;
  return {
    read: data.read ?? "",
    queries: (data.queries ?? []).filter(Boolean).slice(0, 5),
    tags: (data.tags ?? []).map((t) => t.toLowerCase()).filter(Boolean).slice(0, 6),
    countries: (data.countries ?? []).map((c) => c.toUpperCase()).filter(Boolean).slice(0, 4),
  };
}
