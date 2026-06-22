import type { FacetCount, SearchParams, Station } from "./types";

/**
 * Radio-Browser client.
 *
 * The API is a free, browser-friendly, CORS-enabled mirror network. We resolve a
 * working mirror from the official servers list at boot, then pin it for the
 * session. Every endpoint we call is read-only except the click counter, which
 * the project asks us to ping when a station is actually played.
 */

const FALLBACK_MIRRORS = [
  "https://de1.api.radio-browser.info",
  "https://de2.api.radio-browser.info",
  "https://nl1.api.radio-browser.info",
  "https://at1.api.radio-browser.info",
];

let basePromise: Promise<string> | null = null;

async function pickMirror(): Promise<string> {
  // The all.* host is a DNS round-robin over the live mirrors. We ask it for the
  // server list, shuffle, and probe for one that answers a trivial stats call.
  const candidates = [...FALLBACK_MIRRORS];
  try {
    const res = await fetch("https://all.api.radio-browser.info/json/servers", {
      headers: { Accept: "application/json" },
    });
    if (res.ok) {
      const servers = (await res.json()) as { name: string }[];
      const names = [...new Set(servers.map((s) => s.name))]
        .filter(Boolean)
        .map((n) => `https://${n}`);
      // Shuffle so we spread load across the volunteer mirrors.
      for (let i = names.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [names[i], names[j]] = [names[j], names[i]];
      }
      candidates.unshift(...names);
    }
  } catch {
    // Offline or blocked — fall through to the static fallbacks.
  }

  for (const base of candidates) {
    try {
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), 4000);
      const res = await fetch(`${base}/json/stats`, {
        signal: ctl.signal,
        headers: { Accept: "application/json" },
      });
      clearTimeout(t);
      if (res.ok) return base;
    } catch {
      // try next
    }
  }
  // Last resort: trust the first fallback even if the probe failed.
  return FALLBACK_MIRRORS[0];
}

export function base(): Promise<string> {
  if (!basePromise) basePromise = pickMirror();
  return basePromise;
}

async function getJSON<T>(path: string, signal?: AbortSignal): Promise<T> {
  const b = await base();
  const res = await fetch(`${b}${path}`, {
    headers: { Accept: "application/json" },
    signal,
  });
  if (!res.ok) throw new Error(`Radio-Browser ${res.status}`);
  return (await res.json()) as T;
}

export async function searchStations(
  params: SearchParams,
  signal?: AbortSignal,
): Promise<Station[]> {
  const q = new URLSearchParams();
  if (params.name) q.set("name", params.name);
  if (params.tag) q.set("tagList", params.tag);
  if (params.country) q.set("countrycode", params.country);
  if (params.language) q.set("language", params.language);
  q.set("order", params.order ?? "votes");
  q.set("reverse", String(params.reverse ?? true));
  q.set("limit", String(params.limit ?? 60));
  q.set("offset", String(params.offset ?? 0));
  q.set("hidebroken", "true");
  return getJSON<Station[]>(`/json/stations/search?${q.toString()}`, signal);
}

/** Free-text vibe search: matches name OR tag, merged + de-duped by votes. */
export async function vibeSearch(text: string, signal?: AbortSignal): Promise<Station[]> {
  const cleaned = text.trim();
  if (!cleaned) return [];
  const [byName, byTag] = await Promise.all([
    searchStations({ name: cleaned, limit: 50 }, signal).catch(() => []),
    searchStations({ tag: cleaned.toLowerCase(), limit: 50 }, signal).catch(() => []),
  ]);
  const seen = new Set<string>();
  const merged: Station[] = [];
  for (const s of [...byTag, ...byName]) {
    if (seen.has(s.stationuuid)) continue;
    seen.add(s.stationuuid);
    merged.push(s);
  }
  merged.sort((a, b) => b.votes - a.votes);
  return merged;
}

export function topTags(limit = 60, signal?: AbortSignal): Promise<FacetCount[]> {
  return getJSON<FacetCount[]>(
    `/json/tags?order=stationcount&reverse=true&hidebroken=true&limit=${limit}`,
    signal,
  );
}

export function topCountries(limit = 250, signal?: AbortSignal): Promise<
  { name: string; iso_3166_1: string; stationcount: number }[]
> {
  return getJSON(
    `/json/countries?order=stationcount&reverse=true&hidebroken=true&limit=${limit}`,
    signal,
  );
}

export function topLanguages(limit = 120, signal?: AbortSignal): Promise<FacetCount[]> {
  return getJSON<FacetCount[]>(
    `/json/languages?order=stationcount&reverse=true&hidebroken=true&limit=${limit}`,
    signal,
  );
}

/**
 * Resolve the playable URL and register a click (the API's polite analytics).
 * Returns the resolved stream URL. Falls back to the station's known URL.
 */
export async function resolvePlayUrl(station: Station): Promise<string> {
  try {
    const b = await base();
    const res = await fetch(`${b}/json/url/${station.stationuuid}`, {
      headers: { Accept: "application/json" },
    });
    if (res.ok) {
      const data = (await res.json()) as { url?: string; ok?: string };
      if (data.url) return data.url;
    }
  } catch {
    // ignore — the click ping is best-effort
  }
  return station.url_resolved || station.url;
}

/** Up-vote a station (best-effort; the API rate-limits per IP/day). */
export async function voteStation(stationuuid: string): Promise<void> {
  try {
    const b = await base();
    await fetch(`${b}/json/vote/${stationuuid}`, { headers: { Accept: "application/json" } });
  } catch {
    // ignore
  }
}
