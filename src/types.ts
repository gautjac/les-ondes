/** A station as returned by the Radio-Browser API (fields we use). */
export interface Station {
  stationuuid: string;
  name: string;
  url: string;
  url_resolved: string;
  homepage: string;
  favicon: string;
  tags: string;
  country: string;
  countrycode: string;
  state: string;
  language: string;
  languagecodes: string;
  votes: number;
  clickcount: number;
  codec: string;
  bitrate: number;
  hls: number;
  lastcheckok: number;
}

/** A trimmed station shape we persist locally (favourites + last station). */
export interface SavedStation {
  stationuuid: string;
  name: string;
  url_resolved: string;
  favicon: string;
  tags: string;
  country: string;
  countrycode: string;
  language: string;
  codec: string;
  bitrate: number;
  votes: number;
  savedAt: number;
}

export type SortKey = "votes" | "clickcount" | "name" | "bitrate";

export interface SearchParams {
  name?: string;
  tag?: string;
  country?: string; // ISO 3166-1 alpha-2 code
  language?: string;
  order?: SortKey;
  reverse?: boolean;
  limit?: number;
  offset?: number;
}

/** Lightweight name/count pair from the tag/country/language list endpoints. */
export interface FacetCount {
  name: string;
  stationcount: number;
}

export function toSaved(s: Station): SavedStation {
  return {
    stationuuid: s.stationuuid,
    name: s.name,
    url_resolved: s.url_resolved || s.url,
    favicon: s.favicon,
    tags: s.tags,
    country: s.country,
    countrycode: s.countrycode,
    language: s.language,
    codec: s.codec,
    bitrate: s.bitrate,
    votes: s.votes,
    savedAt: Date.now(),
  };
}
