import { StationFavicon } from "./StationFavicon";
import { COPY } from "../constants";
import type { SavedStation } from "../types";

interface Props {
  favourites: SavedStation[];
  currentId: string | null;
  isPlaying: boolean;
  onPlay: (s: SavedStation) => void;
  onRemove: (id: string) => void;
}

export function FavouritesStrip({
  favourites,
  currentId,
  isPlaying,
  onPlay,
  onRemove,
}: Props) {
  return (
    <section>
      <div className="mb-2 flex items-center gap-2">
        <h2 className="font-dial text-[13px] font-bold uppercase tracking-wider text-dial">
          {COPY.favourites}
        </h2>
        <span className="font-mono text-[11px] text-muted">{favourites.length}</span>
      </div>

      {favourites.length === 0 ? (
        <p className="rounded-xl border border-dashed border-cabinet-edge bg-cabinet-panel/40 px-3 py-3 text-[12px] text-muted">
          {COPY.noFavourites}
        </p>
      ) : (
        <div className="scrollthin flex gap-2 overflow-x-auto pb-1">
          {favourites.map((s) => {
            const current = s.stationuuid === currentId;
            return (
              <div
                key={s.stationuuid}
                className={`group relative flex w-[140px] shrink-0 flex-col gap-1.5 rounded-xl border p-2.5 transition-colors cursor-pointer ${
                  current
                    ? "border-dial/50 bg-dial/10"
                    : "border-cabinet-edge bg-cabinet-panel/60 hover:bg-cabinet-raised/70"
                }`}
                onClick={() => onPlay(s)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter") onPlay(s);
                }}
              >
                <div className="flex items-center justify-between">
                  <StationFavicon src={s.favicon} name={s.name} size={32} />
                  {current && isPlaying && (
                    <span className="text-[10px] text-signal" aria-hidden="true">
                      ▶
                    </span>
                  )}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemove(s.stationuuid);
                    }}
                    aria-label="Retirer"
                    className="text-muted opacity-0 transition-opacity hover:text-ember group-hover:opacity-100"
                  >
                    ✕
                  </button>
                </div>
                <p
                  className={`truncate font-dial text-[13px] font-semibold leading-tight ${
                    current ? "text-dial-glow" : "text-bone"
                  }`}
                >
                  {s.name.trim() || "Sans nom"}
                </p>
                <p className="truncate font-mono text-[10px] text-muted">
                  {[s.countrycode?.toUpperCase(), s.bitrate ? `${s.bitrate}k` : null]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
