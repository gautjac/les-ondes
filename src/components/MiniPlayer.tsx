import { createPortal } from "react-dom";
import { StationFavicon } from "./StationFavicon";
import { COPY } from "../constants";
import type { PlayerApi } from "../usePlayer";
import type { SavedStation, Station } from "../types";

interface Props {
  pipWindow: Window | null;
  player: PlayerApi;
  favourites: SavedStation[];
  /** The station shown in the transport (playing, or restored at boot). */
  facing: Station | null;
  onPlaySaved: (s: SavedStation) => void;
}

const PlayPauseIcon = ({ live }: { live: boolean }) =>
  live ? (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <rect x="6" y="5" width="4" height="14" rx="1" />
      <rect x="14" y="5" width="4" height="14" rx="1" />
    </svg>
  ) : (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M8 5v14l11-7z" />
    </svg>
  );

/**
 * The floating mini player. Rendered through a portal into the Document
 * Picture-in-Picture window so it lives in an always-on-top OS window above
 * every other app — yet shares App's player + favourites state, so audio keeps
 * flowing and the two faces stay in sync. Its whole job: pick among your ondes.
 */
export function MiniPlayer({
  pipWindow,
  player,
  favourites,
  facing,
  onPlaySaved,
}: Props) {
  if (!pipWindow) return null;

  const { state } = player;
  const playing = state === "playing";
  const live = playing || state === "buffering" || state === "connecting";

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

  return createPortal(
    <div className="flex h-screen flex-col bg-cabinet text-bone">
      {/* Now-playing strip */}
      <header className="relative shrink-0 cabinet-grain border-b border-cabinet-edge">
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

        <div className="flex items-center gap-3 p-3">
          {facing ? (
            <StationFavicon src={facing.favicon} name={facing.name} size={44} />
          ) : (
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-md bg-cabinet-edge text-dial-dim text-xl">
              ◎
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span
                className={`inline-block h-1.5 w-1.5 rounded-full ${
                  playing
                    ? "bg-signal shadow-[0_0_8px_#74d39a]"
                    : live
                      ? "bg-dial animate-glowPulse"
                      : "bg-muted/40"
                }`}
              />
              <span
                className={`font-mono text-[9px] tracking-[0.18em] ${statusColor}`}
              >
                {status}
              </span>
            </div>
            <p className="mt-0.5 truncate font-dial text-base font-bold leading-tight text-dial-glow dial-glow">
              {facing ? facing.name.trim() || "Sans nom" : "— libre —"}
            </p>
          </div>

          <button
            onClick={player.toggle}
            disabled={!facing}
            aria-label={playing ? "Pause" : "Jouer"}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-b from-dial to-dial-warm text-cabinet shadow-knob transition-transform active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <PlayPauseIcon live={live} />
          </button>
        </div>
      </header>

      {/* Favourites picker */}
      <div className="flex items-center justify-between px-3 pt-2.5 pb-1">
        <span className="font-dial text-[11px] font-bold uppercase tracking-wide text-dust">
          {COPY.favourites}
        </span>
        {favourites.length > 0 && (
          <span className="font-mono text-[10px] text-muted">
            {favourites.length}
          </span>
        )}
      </div>

      <div className="scrollthin min-h-0 flex-1 space-y-1 overflow-y-auto px-2 pb-2">
        {favourites.length === 0 ? (
          <p className="px-2 py-8 text-center text-[12px] leading-relaxed text-muted">
            {COPY.noFavourites}
          </p>
        ) : (
          favourites.map((s) => {
            const isCurrent = facing?.stationuuid === s.stationuuid;
            const isPlayingThis =
              player.current?.stationuuid === s.stationuuid && playing;
            return (
              <button
                key={s.stationuuid}
                onClick={() => onPlaySaved(s)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors ${
                  isCurrent
                    ? "bg-dial/15"
                    : "hover:bg-cabinet-panel/60"
                }`}
              >
                <StationFavicon src={s.favicon} name={s.name} size={32} />
                <span
                  className={`min-w-0 flex-1 truncate font-dial text-[13px] font-semibold ${
                    isCurrent ? "text-dial-glow" : "text-bone"
                  }`}
                >
                  {s.name.trim() || "Sans nom"}
                </span>
                {isPlayingThis ? (
                  <span className="flex shrink-0 items-end gap-[2px] h-3.5" aria-label="En onde">
                    {[0, 1, 2].map((i) => (
                      <span
                        key={i}
                        className="w-[2px] rounded-sm bg-signal animate-glowPulse"
                        style={{
                          height: `${50 + i * 18}%`,
                          animationDelay: `${i * 160}ms`,
                        }}
                      />
                    ))}
                  </span>
                ) : (
                  <span
                    className="shrink-0 text-dial-dim opacity-0 transition-opacity group-hover:opacity-100"
                    aria-hidden="true"
                  >
                    ▷
                  </span>
                )}
              </button>
            );
          })
        )}
      </div>

      <footer className="shrink-0 border-t border-cabinet-edge/70 bg-cabinet-deep/40 px-3 py-1.5 text-center font-mono text-[9px] text-muted/60">
        ◎ Les Ondes
      </footer>
    </div>,
    pipWindow.document.body,
  );
}
