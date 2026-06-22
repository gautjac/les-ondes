import { StationFavicon } from "./StationFavicon";
import type { Station } from "../types";

interface Props {
  station: Station;
  isCurrent: boolean;
  isPlaying: boolean;
  isFavourite: boolean;
  onPlay: () => void;
  onToggleFav: () => void;
}

function topTags(tags: string, n = 3): string[] {
  return tags
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, n);
}

export function StationRow({
  station,
  isCurrent,
  isPlaying,
  isFavourite,
  onPlay,
  onToggleFav,
}: Props) {
  return (
    <div
      className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors cursor-pointer border ${
        isCurrent
          ? "bg-dial/10 border-dial/40"
          : "border-transparent hover:bg-cabinet-raised/70"
      }`}
      onClick={onPlay}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onPlay();
        }
      }}
    >
      <div className="relative">
        <StationFavicon src={station.favicon} name={station.name} size={42} />
        {isCurrent && (
          <span
            className={`absolute -bottom-1 -right-1 grid place-items-center h-4 w-4 rounded-full bg-cabinet text-[9px] ${
              isPlaying ? "text-signal" : "text-dust"
            }`}
            aria-hidden="true"
          >
            {isPlaying ? "▶" : "❚❚"}
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p
            className={`truncate font-dial text-[15px] font-semibold leading-tight ${
              isCurrent ? "text-dial-glow" : "text-bone"
            }`}
          >
            {station.name.trim() || "Sans nom"}
          </p>
        </div>
        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted">
          {station.countrycode && (
            <span className="font-mono uppercase text-dust">{station.countrycode}</span>
          )}
          {station.bitrate > 0 && (
            <span className="font-mono">{station.bitrate}k</span>
          )}
          {station.codec && <span className="uppercase">{station.codec}</span>}
          <span className="truncate text-muted/80">
            {topTags(station.tags).join(" · ")}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <span
          className="hidden sm:flex items-center gap-1 text-[11px] text-muted font-mono"
          title={`${station.votes} votes`}
        >
          ♡ {station.votes}
        </span>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleFav();
          }}
          aria-label={isFavourite ? "Retirer des favorites" : "Ajouter aux favorites"}
          className={`grid h-8 w-8 place-items-center rounded-lg text-lg transition-colors ${
            isFavourite
              ? "text-dial-glow"
              : "text-muted hover:text-dial opacity-60 group-hover:opacity-100"
          }`}
        >
          {isFavourite ? "★" : "☆"}
        </button>
      </div>
    </div>
  );
}
