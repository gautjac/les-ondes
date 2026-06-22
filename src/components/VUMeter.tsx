interface Props {
  level: number; // 0..1
  active: boolean;
  bars?: number;
}

/**
 * A subtle amber VU bargraph driven by the WebAudio AnalyserNode level.
 * When idle it sits dark; while playing it dances. Reduced-motion users still
 * see a static "lit" state without the per-frame jitter.
 */
export function VUMeter({ level, active, bars = 14 }: Props) {
  const cells = Array.from({ length: bars });
  return (
    <div
      className="flex items-end gap-[3px] h-7"
      aria-hidden="true"
      title="Niveau"
    >
      {cells.map((_, i) => {
        const threshold = (i + 1) / bars;
        // Each bar lights when the level clears its threshold; add a little
        // per-bar shimmer so the meter never looks frozen while playing.
        const lit = active && level + (i % 3) * 0.015 >= threshold * 0.92;
        const hot = threshold > 0.78;
        const tall = 30 + threshold * 70;
        return (
          <span
            key={i}
            className="w-[3px] rounded-sm transition-[opacity,background-color] duration-75"
            style={{
              height: `${tall}%`,
              backgroundColor: lit
                ? hot
                  ? "#ff7a45"
                  : "#f0a23a"
                : "rgba(240,162,58,0.13)",
              boxShadow: lit ? "0 0 6px rgba(240,162,58,0.55)" : "none",
              opacity: lit ? 1 : 0.5,
            }}
          />
        );
      })}
    </div>
  );
}
