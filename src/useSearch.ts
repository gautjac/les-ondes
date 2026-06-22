import { useCallback, useEffect, useRef, useState } from "react";
import { searchStations, vibeSearch } from "./radio";
import type { Station } from "./types";
import type { ActiveFilter } from "./components/SearchBar";

export interface SearchState {
  stations: Station[];
  loading: boolean;
  error: string | null;
}

const DEBOUNCE = 320;

/**
 * Drives the station list from the current free-text query + active chip filter.
 * Debounced, abortable, and resilient: a failed mirror call surfaces a friendly
 * error instead of an empty void.
 */
export function useSearch(query: string, active: ActiveFilter | null): SearchState {
  const [stations, setStations] = useState<Station[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ctrlRef = useRef<AbortController | null>(null);

  const run = useCallback(async (q: string, filter: ActiveFilter | null) => {
    ctrlRef.current?.abort();
    const ctrl = new AbortController();
    ctrlRef.current = ctrl;
    setLoading(true);
    setError(null);

    try {
      let results: Station[] = [];
      const text = q.trim();

      if (filter && filter.kind !== "text") {
        // A chip is active. Combine it with any typed text where it makes sense.
        if (filter.kind === "tag") {
          results = await searchStations(
            { tag: filter.value, name: text || undefined, limit: 80 },
            ctrl.signal,
          );
        } else if (filter.kind === "country") {
          results = await searchStations(
            { country: filter.value, name: text || undefined, limit: 80 },
            ctrl.signal,
          );
        } else if (filter.kind === "language") {
          results = await searchStations(
            { language: filter.value, name: text || undefined, limit: 80 },
            ctrl.signal,
          );
        } else if (filter.kind === "vibe") {
          results = await vibeSearch(`${filter.value} ${text}`.trim(), ctrl.signal);
        }
      } else if (text) {
        // Free text only → name + tag merge (the signature vibe search).
        results = await vibeSearch(text, ctrl.signal);
      } else {
        // Nothing specified → the most-loved stations as a landing view.
        results = await searchStations({ order: "votes", limit: 60 }, ctrl.signal);
      }

      if (!ctrl.signal.aborted) setStations(results);
    } catch (e) {
      if (ctrl.signal.aborted) return;
      setError(
        e instanceof Error && e.message.includes("Radio-Browser")
          ? "Le réseau d'ondes ne répond pas. Réessaie dans un instant."
          : "Échec du balayage.",
      );
      setStations([]);
    } finally {
      if (!ctrl.signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = setTimeout(() => void run(query, active), DEBOUNCE);
    return () => clearTimeout(id);
  }, [query, active, run]);

  return { stations, loading, error };
}
