import { useEffect, useRef } from "react";
import {
  COPY,
  TAG_CHIPS,
  COUNTRY_CHIPS,
  LANGUAGE_CHIPS,
  VIBE_CHIPS,
  type Chip,
} from "../constants";

export interface ActiveFilter {
  kind: Chip["kind"] | "text";
  value: string;
  label: string;
}

interface Props {
  query: string;
  onQuery: (q: string) => void;
  active: ActiveFilter | null;
  onChip: (chip: Chip) => void;
  onClear: () => void;
}

const GROUPS: { title: string; chips: Chip[] }[] = [
  { title: "Genres", chips: TAG_CHIPS },
  { title: "Pays", chips: COUNTRY_CHIPS },
  { title: "Langues", chips: LANGUAGE_CHIPS },
  { title: "Ambiances", chips: VIBE_CHIPS },
];

export function SearchBar({ query, onQuery, active, onChip, onClear }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "/" && document.activeElement !== inputRef.current) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="space-y-3">
      <div className="relative">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-dial-dim">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <line x1="21" y1="21" x2="16.5" y2="16.5" />
          </svg>
        </span>
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          placeholder={COPY.searchPlaceholder}
          className="w-full rounded-xl border border-cabinet-edge bg-cabinet-panel/80 py-3 pl-10 pr-24 font-body text-[15px] text-bone shadow-inset placeholder:text-muted focus:border-dial/60 focus:outline-none focus:ring-2 focus:ring-dial/20"
          aria-label="Rechercher une station"
        />
        <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border border-cabinet-edge bg-cabinet px-1.5 py-0.5 font-mono text-[10px] text-muted sm:block">
          /
        </kbd>
      </div>

      {active && (
        <div className="flex items-center gap-2 text-[12px]">
          <span className="text-muted">Filtre :</span>
          <button
            onClick={onClear}
            className="inline-flex items-center gap-1.5 rounded-full bg-dial/15 px-2.5 py-1 font-medium text-dial-glow ring-1 ring-dial/30 hover:bg-dial/25 transition-colors"
          >
            {active.label}
            <span aria-hidden="true">✕</span>
          </button>
        </div>
      )}

      <div className="scrollthin -mx-1 max-h-[124px] overflow-y-auto px-1">
        {GROUPS.map((g) => (
          <div key={g.title} className="mb-2 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 w-full text-[10px] font-mono uppercase tracking-wider text-muted/70 sm:w-auto">
              {g.title}
            </span>
            {g.chips.map((chip) => {
              const on = active?.kind === chip.kind && active.value === chip.value;
              return (
                <button
                  key={`${chip.kind}-${chip.value}`}
                  onClick={() => onChip(chip)}
                  className={`rounded-full px-2.5 py-1 text-[12px] font-medium transition-colors ${
                    on
                      ? "bg-dial text-cabinet"
                      : "bg-cabinet-raised/70 text-dust hover:bg-cabinet-edge hover:text-bone"
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
