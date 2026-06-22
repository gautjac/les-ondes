import { VUMeter } from "./VUMeter";
import { StationFavicon } from "./StationFavicon";
import { COPY } from "../constants";
import type { PlayerApi } from "../usePlayer";

interface Props {
  player: PlayerApi;
  isFavourite: boolean;
  onToggleFav: () => void;
}

const SpeakerIcon = ({ muted }: { muted: boolean }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" stroke="none" />
    {muted ? (
      <>
        <line x1="22" y1="9" x2="16" y2="15" />
        <line x1="16" y1="9" x2="22" y2="15" />
      </>
    ) : (
      <>
        <path d="M15.5 8.5a5 5 0 0 1 0 7" />
        <path d="M18.5 5.5a9 9 0 0 1 0 13" />
      </>
    )}
  </svg>
);

export function Transport({ player, isFavourite, onToggleFav }: Props) {
  const { current, state, level, volume } = player;
  const playing = state === "playing";
  const live = state === "playing" || state === "buffering" || state === "connecting";

  let status: string = COPY.off;
  let statusColor = "text-muted";
  if (state === "connecting") {
    status = COPY.connecting;
    statusColor = "text-dial";
  } else if (state === "buffering") {
    status = COPY.buffering;
    statusColor = "text-dial";
  } else if (state === "playing") {
    status = COPY.onAir;
    statusColor = "text-signal";
  } else if (state === "error") {
    status = COPY.deadStream;
    statusColor = "text-ember";
  }

  return (
    <section className="relative overflow-hidden rounded-2xl border border-cabinet-edge cabinet-grain shadow-cabinet">
      {/* Dial light bar across the top */}
      <div className="relative h-1 w-full overflow-hidden bg-cabinet-deep">
        <div
          className={`absolute inset-0 ${live ? "opacity-100" : "opacity-30"}`}
          style={{
            background:
              "linear-gradient(90deg, transparent, rgba(240,162,58,0.9), transparent)",
          }}
        />
        {(state === "connecting" || state === "buffering") && (
          <div className="absolute inset-y-0 w-1/3 bg-dial-glow/80 blur-[1px] animate-sweep" />
        )}
      </div>

      <div className="flex items-center gap-4 p-4">
        {/* Tuning indicator + station face */}
        <div className="relative shrink-0">
          {current ? (
            <StationFavicon src={current.favicon} name={current.name} size={56} />
          ) : (
            <div className="grid h-14 w-14 place-items-center rounded-md bg-cabinet-edge text-dial-dim text-2xl">
              ◎
            </div>
          )}
        </div>

        {/* Dial display */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span
              className={`inline-block h-2 w-2 rounded-full ${
                playing
                  ? "bg-signal shadow-[0_0_8px_#74d39a]"
                  : live
                    ? "bg-dial animate-glowPulse"
                    : "bg-muted/40"
              }`}
            />
            <span className={`font-mono text-[10px] tracking-[0.2em] ${statusColor}`}>
              {status}
            </span>
          </div>
          <p className="mt-1 truncate font-dial text-xl font-bold text-dial-glow dial-glow">
            {current ? current.name.trim() || "Sans nom" : "— libre —"}
          </p>
          <p className="mt-0.5 truncate font-mono text-[11px] text-dust">
            {current
              ? [
                  current.countrycode?.toUpperCase(),
                  current.codec,
                  current.bitrate ? `${current.bitrate} kbps` : null,
                ]
                  .filter(Boolean)
                  .join("  ·  ")
              : COPY.tagline}
          </p>
        </div>

        {/* VU meter */}
        <div className="hidden sm:block shrink-0 rounded-md grille px-2 py-1">
          <VUMeter level={level} active={playing} />
        </div>
      </div>

      {/* Controls deck */}
      <div className="flex items-center gap-3 border-t border-cabinet-edge/70 bg-cabinet-deep/40 px-4 py-3">
        <button
          onClick={player.toggle}
          disabled={!current}
          aria-label={playing ? "Pause" : "Jouer"}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gradient-to-b from-dial to-dial-warm text-cabinet shadow-knob transition-transform active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {live ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <rect x="6" y="5" width="4" height="14" rx="1" />
              <rect x="14" y="5" width="4" height="14" rx="1" />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
          )}
        </button>

        {current && (
          <button
            onClick={onToggleFav}
            aria-label={isFavourite ? "Retirer des favorites" : "Ajouter aux favorites"}
            className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-lg transition-colors ${
              isFavourite ? "text-dial-glow" : "text-muted hover:text-dial"
            }`}
          >
            {isFavourite ? "★" : "☆"}
          </button>
        )}

        {/* Volume knob slider */}
        <div className="flex flex-1 items-center gap-2 text-muted">
          <button
            onClick={() => player.setVolume(volume > 0 ? 0 : 0.7)}
            aria-label={volume > 0 ? "Couper le son" : "Rétablir le son"}
            className="shrink-0 text-dust hover:text-dial transition-colors"
          >
            <SpeakerIcon muted={volume === 0} />
          </button>
          <input
            type="range"
            className="vol flex-1 cursor-pointer"
            min={0}
            max={1}
            step={0.01}
            value={volume}
            style={{ ["--fill" as string]: `${volume * 100}%` }}
            onChange={(e) => player.setVolume(Number(e.target.value))}
            aria-label="Volume"
          />
          <span className="w-8 shrink-0 text-right font-mono text-[11px] text-dust">
            {Math.round(volume * 100)}
          </span>
        </div>
      </div>
    </section>
  );
}
