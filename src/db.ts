import Dexie, { type Table } from "dexie";
import type { SavedStation } from "./types";

/** App-wide persisted settings (single row, id = "settings"). */
export interface Settings {
  id: string;
  volume: number; // 0..1
  lastStationId: string | null;
  onboarded: boolean;
}

class OndesDB extends Dexie {
  favourites!: Table<SavedStation, string>;
  lastStation!: Table<SavedStation, string>;
  settings!: Table<Settings, string>;

  constructor() {
    super("les-ondes");
    this.version(1).stores({
      favourites: "stationuuid, name, savedAt, votes",
      lastStation: "stationuuid",
      settings: "id",
    });
  }
}

export const db = new OndesDB();

export const DEFAULT_SETTINGS: Settings = {
  id: "settings",
  volume: 0.7,
  lastStationId: null,
  onboarded: false,
};

export async function getSettings(): Promise<Settings> {
  const s = await db.settings.get("settings");
  if (s) return s;
  await db.settings.put(DEFAULT_SETTINGS);
  return DEFAULT_SETTINGS;
}

export async function patchSettings(patch: Partial<Omit<Settings, "id">>): Promise<void> {
  const current = await getSettings();
  await db.settings.put({ ...current, ...patch });
}

export async function isFavourite(id: string): Promise<boolean> {
  return (await db.favourites.get(id)) !== undefined;
}

export async function toggleFavourite(s: SavedStation): Promise<boolean> {
  const existing = await db.favourites.get(s.stationuuid);
  if (existing) {
    await db.favourites.delete(s.stationuuid);
    return false;
  }
  await db.favourites.put(s);
  return true;
}

export async function rememberLastStation(s: SavedStation): Promise<void> {
  await db.transaction("rw", db.lastStation, db.settings, async () => {
    await db.lastStation.clear();
    await db.lastStation.put(s);
    await patchSettings({ lastStationId: s.stationuuid });
  });
}

export async function getLastStation(): Promise<SavedStation | undefined> {
  return (await db.lastStation.toArray())[0];
}
