import { useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Transport } from "./components/Transport";
import { SearchBar, type ActiveFilter } from "./components/SearchBar";
import { StationRow } from "./components/StationRow";
import { FavouritesStrip } from "./components/FavouritesStrip";
import { VibePanel } from "./components/VibePanel";
import { Onboarding } from "./components/Onboarding";
import { MiniPlayer } from "./components/MiniPlayer";
import { usePlayer } from "./usePlayer";
import { useSearch } from "./useSearch";
import { useDocumentPiP } from "./useDocumentPiP";
import { searchStations, vibeSearch } from "./radio";
import {
  db,
  getSettings,
  getLastStation,
  patchSettings,
  toggleFavourite,
} from "./db";
import { COPY, type Chip } from "./constants";
import { toSaved, type SavedStation, type SortKey, type Station } from "./types";

type Tab = "search" | "favourites";

const SORTS: { key: SortKey; label: string }[] = [
  { key: "votes", label: "Aimées" },
  { key: "clickcount", label: "Écoutées" },
  { key: "name", label: "A→Z" },
];

export default function App() {
  const [ready, setReady] = useState(false);
  const [onboarded, setOnboarded] = useState(true);
  const [initialVolume, setInitialVolume] = useState(0.7);

  const [query, setQuery] = useState("");
  const [active, setActive] = useState<ActiveFilter | null>(null);
  const [sort, setSort] = useState<SortKey>("votes");
  const [tab, setTab] = useState<Tab>("search");

  // Vibe results override the live search when present.
  const [vibeStations, setVibeStations] = useState<Station[] | null>(null);
  const [vibeNote, setVibeNote] = useState<string | null>(null);

  const player = usePlayer(initialVolume);
  const live = useSearch(query, vibeStations ? null : active);
  const pip = useDocumentPiP();

  const favourites =
    useLiveQuery(() => db.favourites.orderBy("savedAt").reverse().toArray(), []) ?? [];
  const favIds = useMemo(
    () => new Set(favourites.map((f) => f.stationuuid)),
    [favourites],
  );

  // Boot: load settings, restore last station + volume, show onboarding once.
  useEffect(() => {
    void (async () => {
      const settings = await getSettings();
      setInitialVolume(settings.volume);
      player.setVolume(settings.volume);
      setOnboarded(settings.onboarded);
      const last = await getLastStation();
      if (last) {
        // Restore the face without auto-playing (browsers block autoplay anyway).
        restoreLast(last);
      }
      setReady(true);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Show the last station in the transport without starting audio.
  function restoreLast(s: SavedStation) {
    const synthetic: Station = {
      stationuuid: s.stationuuid,
      name: s.name,
      url: s.url_resolved,
      url_resolved: s.url_resolved,
      homepage: "",
      favicon: s.favicon,
      tags: s.tags,
      country: s.country,
      countrycode: s.countrycode,
      state: "",
      language: s.language,
      languagecodes: "",
      votes: s.votes,
      clickcount: 0,
      codec: s.codec,
      bitrate: s.bitrate,
      hls: 0,
      lastcheckok: 1,
    };
    setRestored(synthetic);
  }
  const [restored, setRestored] = useState<Station | null>(null);

  // The transport shows the actively-playing station, else the restored one.
  const facing = player.current ?? restored;

  function dismissOnboarding() {
    setOnboarded(true);
    void patchSettings({ onboarded: true });
  }

  function onChip(chip: Chip) {
    setVibeStations(null);
    setVibeNote(null);
    if (active?.kind === chip.kind && active.value === chip.value) {
      setActive(null);
    } else {
      setActive({ kind: chip.kind, value: chip.value, label: chip.label });
    }
    setTab("search");
  }

  function clearFilter() {
    setActive(null);
    setVibeStations(null);
    setVibeNote(null);
  }

  function onQuery(q: string) {
    setQuery(q);
    if (vibeStations) {
      setVibeStations(null);
      setVibeNote(null);
    }
  }

  // Run the Opus plan against Radio-Browser and merge into one ranked list.
  async function onVibePlan(
    queries: string[],
    tags: string[],
    countries: string[],
    read: string,
  ) {
    setTab("search");
    setActive(null);
    setVibeNote(read || null);
    const seen = new Set<string>();
    const merged: Station[] = [];
    const add = (list: Station[]) => {
      for (const s of list) {
        if (seen.has(s.stationuuid)) continue;
        seen.add(s.stationuuid);
        merged.push(s);
      }
    };
    const jobs: Promise<Station[]>[] = [
      ...tags.map((t) => searchStations({ tag: t, limit: 30 }).catch(() => [])),
      ...queries.map((q) => vibeSearch(q).catch(() => [])),
      ...countries.map((c) => searchStations({ country: c, limit: 20 }).catch(() => [])),
    ];
    const results = await Promise.all(jobs);
    results.forEach(add);
    merged.sort((a, b) => b.votes - a.votes);
    setVibeStations(merged);
  }

  async function onToggleFav(s: Station) {
    await toggleFavourite(toSaved(s));
  }

  function playSaved(s: SavedStation) {
    setRestored(null);
    player.play({
      stationuuid: s.stationuuid,
      name: s.name,
      url: s.url_resolved,
      url_resolved: s.url_resolved,
      homepage: "",
      favicon: s.favicon,
      tags: s.tags,
      country: s.country,
      countrycode: s.countrycode,
      state: "",
      language: s.language,
      languagecodes: "",
      votes: s.votes,
      clickcount: 0,
      codec: s.codec,
      bitrate: s.bitrate,
      hls: 0,
      lastcheckok: 1,
    });
  }

  // The list shown in the results pane.
  const sourceStations = vibeStations ?? live.stations;
  const sortedStations = useMemo(() => {
    const arr = [...sourceStations];
    if (sort === "name") arr.sort((a, b) => a.name.localeCompare(b.name));
    else if (sort === "clickcount") arr.sort((a, b) => b.clickcount - a.clickcount);
    else arr.sort((a, b) => b.votes - a.votes);
    return arr;
  }, [sourceStations, sort]);

  const loading = vibeStations ? false : live.loading;

  if (!ready) {
    return (
      <div className="grid min-h-screen place-items-center text-dial-dim">
        <span className="animate-glowPulse font-dial text-lg">◎ Les Ondes</span>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col gap-4 px-3 py-5 sm:px-4">
      {!onboarded && <Onboarding onDone={dismissOnboarding} />}

      {/* Masthead */}
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-cabinet-deep text-dial shadow-dial">
            ◎
          </span>
          <div>
            <h1 className="font-dial text-lg font-bold leading-none tracking-wide text-dial-glow dial-glow">
              LES ONDES
            </h1>
            <p className="font-mono text-[10px] text-muted">FM · AM · ∞</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {pip.supported && (
            <button
              onClick={() => {
                if (pip.pipWindow) pip.close();
                else void pip.open();
              }}
              aria-label={pip.pipWindow ? "Fermer le mini-poste" : "Détacher un mini-poste flottant"}
              className={`grid h-8 w-8 place-items-center rounded-lg transition-colors ${
                pip.pipWindow ? "text-dial-glow" : "text-muted hover:text-dial"
              }`}
              title={pip.pipWindow ? "Fermer le mini-poste" : "Mini-poste flottant"}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="4" width="18" height="14" rx="2" />
                <rect x="11" y="10" width="8" height="6" rx="1" fill="currentColor" stroke="none" />
              </svg>
            </button>
          )}
          <button
            onClick={() => {
              setOnboarded(false);
            }}
            aria-label="Revoir l'intro"
            className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:text-dial transition-colors"
            title="À propos"
          >
            ?
          </button>
        </div>
      </header>

      <MiniPlayer
        pipWindow={pip.pipWindow}
        player={player}
        favourites={favourites}
        facing={facing}
        onPlaySaved={playSaved}
      />

      <Transport
        player={player}
        isFavourite={facing ? favIds.has(facing.stationuuid) : false}
        onToggleFav={() => facing && onToggleFav(facing)}
      />

      <VibePanel onPlan={onVibePlan} />

      {/* Tabs */}
      <div className="flex items-center gap-1 rounded-lg bg-cabinet-panel/50 p-1">
        {(["search", "favourites"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 rounded-md py-1.5 font-dial text-[13px] font-bold uppercase tracking-wide transition-colors ${
              tab === t ? "bg-cabinet-edge text-dial-glow" : "text-muted hover:text-dust"
            }`}
          >
            {t === "search" ? "Le cadran" : COPY.favourites}
            {t === "favourites" && favourites.length > 0 && (
              <span className="ml-1.5 font-mono text-[10px] text-dial">
                {favourites.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {tab === "search" ? (
        <>
          <SearchBar
            query={query}
            onQuery={onQuery}
            active={active}
            onChip={onChip}
            onClear={clearFilter}
          />

          {/* Sort + count bar */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1">
              {SORTS.map((s) => (
                <button
                  key={s.key}
                  onClick={() => setSort(s.key)}
                  className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                    sort === s.key
                      ? "bg-dial/15 text-dial-glow"
                      : "text-muted hover:text-dust"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <span className="font-mono text-[11px] text-muted">
              {loading ? COPY.searching : `${sortedStations.length} stations`}
            </span>
          </div>

          {vibeNote && (
            <p className="rounded-lg bg-dial/10 px-3 py-2 text-[12px] italic text-dial-glow">
              ✦ {vibeNote}
            </p>
          )}

          {/* Results */}
          <div className="scrollthin -mx-1 flex-1 space-y-1 overflow-y-auto px-1">
            {live.error && !loading && (
              <p className="rounded-lg border border-ember/30 bg-ember/10 px-3 py-3 text-[13px] text-ember">
                {live.error}
              </p>
            )}
            {loading && sortedStations.length === 0 && (
              <div className="space-y-2 pt-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-[58px] animate-glowPulse rounded-xl bg-cabinet-panel/40"
                    style={{ animationDelay: `${i * 90}ms` }}
                  />
                ))}
              </div>
            )}
            {!loading && !live.error && sortedStations.length === 0 && (
              <p className="px-2 py-8 text-center text-[13px] text-muted">
                {COPY.noResults}
              </p>
            )}
            {sortedStations.map((s) => (
              <StationRow
                key={s.stationuuid}
                station={s}
                isCurrent={facing?.stationuuid === s.stationuuid}
                isPlaying={
                  player.current?.stationuuid === s.stationuuid &&
                  player.state === "playing"
                }
                isFavourite={favIds.has(s.stationuuid)}
                onPlay={() => {
                  setRestored(null);
                  player.play(s);
                }}
                onToggleFav={() => onToggleFav(s)}
              />
            ))}
          </div>
        </>
      ) : (
        <div className="flex-1">
          <FavouritesStrip
            favourites={favourites}
            currentId={facing?.stationuuid ?? null}
            isPlaying={player.state === "playing"}
            onPlay={playSaved}
            onRemove={(id) => void db.favourites.delete(id)}
          />
          {favourites.length > 0 && (
            <div className="mt-3 space-y-1">
              {favourites.map((s) => (
                <StationRow
                  key={s.stationuuid}
                  station={{
                    stationuuid: s.stationuuid,
                    name: s.name,
                    url: s.url_resolved,
                    url_resolved: s.url_resolved,
                    homepage: "",
                    favicon: s.favicon,
                    tags: s.tags,
                    country: s.country,
                    countrycode: s.countrycode,
                    state: "",
                    language: s.language,
                    languagecodes: "",
                    votes: s.votes,
                    clickcount: 0,
                    codec: s.codec,
                    bitrate: s.bitrate,
                    hls: 0,
                    lastcheckok: 1,
                  }}
                  isCurrent={facing?.stationuuid === s.stationuuid}
                  isPlaying={
                    player.current?.stationuuid === s.stationuuid &&
                    player.state === "playing"
                  }
                  isFavourite
                  onPlay={() => playSaved(s)}
                  onToggleFav={() => void db.favourites.delete(s.stationuuid)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      <footer className="pt-1 text-center font-mono text-[10px] text-muted/60">
        Les Ondes · données{" "}
        <a
          href="https://www.radio-browser.info"
          target="_blank"
          rel="noreferrer"
          className="underline decoration-dotted hover:text-dust"
        >
          Radio-Browser
        </a>{" "}
        · l'Atelier
      </footer>
    </div>
  );
}
