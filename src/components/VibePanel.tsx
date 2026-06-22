import { useState } from "react";
import { planVibe } from "../api";
import { COPY } from "../constants";

interface Props {
  onPlan: (queries: string[], tags: string[], countries: string[], read: string) => void;
}

/**
 * Optional Opus "vibe → stations". The app works fully without it; this is a
 * shortcut that turns a mood sentence into concrete Radio-Browser searches.
 */
export function VibePanel({ onPlan }: Props) {
  const [open, setOpen] = useState(false);
  const [mood, setMood] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [read, setRead] = useState<string | null>(null);

  async function run() {
    const m = mood.trim();
    if (!m || loading) return;
    setLoading(true);
    setError(null);
    setRead(null);
    try {
      const plan = await planVibe(m, "fr");
      setRead(plan.read || null);
      onPlan(plan.queries, plan.tags, plan.countries, plan.read);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Le curateur n'a pas répondu.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-xl border border-cabinet-edge bg-gradient-to-br from-cabinet-panel/80 to-cabinet-raised/40">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between px-3.5 py-2.5 text-left"
        aria-expanded={open}
      >
        <span className="flex items-center gap-2">
          <span className="text-dial" aria-hidden="true">✦</span>
          <span className="font-dial text-[13px] font-bold uppercase tracking-wider text-bone">
            Le curateur
          </span>
          <span className="rounded bg-dial/15 px-1.5 py-0.5 font-mono text-[9px] text-dial">
            IA
          </span>
        </span>
        <span className={`text-muted transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true">
          ⌄
        </span>
      </button>

      {open && (
        <div className="space-y-2.5 px-3.5 pb-3.5 animate-riseIn">
          <p className="text-[12px] text-muted">{COPY.vibePrompt}</p>
          <textarea
            value={mood}
            onChange={(e) => setMood(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) run();
            }}
            rows={2}
            placeholder={COPY.vibeExample}
            className="w-full resize-none rounded-lg border border-cabinet-edge bg-cabinet-deep/60 px-3 py-2 font-body text-[14px] text-bone shadow-inset placeholder:text-muted/70 focus:border-dial/50 focus:outline-none"
          />
          <div className="flex items-center justify-between gap-3">
            <button
              onClick={run}
              disabled={loading || !mood.trim()}
              className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-b from-dial to-dial-warm px-3.5 py-1.5 font-dial text-[13px] font-bold text-cabinet shadow-knob transition-transform active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <span className="inline-block h-3 w-3 rounded-full border-2 border-cabinet/40 border-t-cabinet animate-spin" />
                  Le curateur écoute…
                </>
              ) : (
                "Trouver des ondes"
              )}
            </button>
            <span className="font-mono text-[10px] text-muted/70">⌘↵</span>
          </div>
          {read && !loading && (
            <p className="rounded-lg bg-dial/10 px-3 py-2 text-[12px] italic text-dial-glow">
              “{read}”
            </p>
          )}
          {error && (
            <p className="text-[12px] text-ember">{error}</p>
          )}
        </div>
      )}
    </section>
  );
}
