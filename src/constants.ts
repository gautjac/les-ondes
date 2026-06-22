/** Curated quick-filter chips — the fast paths into the dial. */

export interface Chip {
  label: string;
  kind: "tag" | "country" | "language" | "vibe";
  value: string;
}

// Genre / tag chips (Radio-Browser tag slugs).
export const TAG_CHIPS: Chip[] = [
  { label: "Jazz", kind: "tag", value: "jazz" },
  { label: "Jazz manouche", kind: "vibe", value: "gypsy jazz manouche" },
  { label: "Classique", kind: "tag", value: "classical" },
  { label: "Ambient", kind: "tag", value: "ambient" },
  { label: "Lo-fi", kind: "tag", value: "lofi" },
  { label: "Chanson", kind: "tag", value: "chanson" },
  { label: "Folk", kind: "tag", value: "folk" },
  { label: "Reggae", kind: "tag", value: "reggae" },
  { label: "Électro", kind: "tag", value: "electronic" },
  { label: "Blues", kind: "tag", value: "blues" },
  { label: "Trad québécois", kind: "vibe", value: "quebec trad folk" },
  { label: "Nouvelles", kind: "tag", value: "news" },
];

// Country chips — ISO 3166-1 alpha-2 codes.
export const COUNTRY_CHIPS: Chip[] = [
  { label: "Canada", kind: "country", value: "CA" },
  { label: "Québec", kind: "vibe", value: "quebec montreal" },
  { label: "France", kind: "country", value: "FR" },
  { label: "Acadie", kind: "vibe", value: "acadie acadienne" },
  { label: "Belgique", kind: "country", value: "BE" },
  { label: "Brésil", kind: "country", value: "BR" },
  { label: "Japon", kind: "country", value: "JP" },
  { label: "Sénégal", kind: "country", value: "SN" },
];

// Language chips.
export const LANGUAGE_CHIPS: Chip[] = [
  { label: "Français", kind: "language", value: "french" },
  { label: "Anglais", kind: "language", value: "english" },
  { label: "Espagnol", kind: "language", value: "spanish" },
  { label: "Portugais", kind: "language", value: "portuguese" },
];

// Vibe chips — free-text moods run through the name+tag merge.
export const VIBE_CHIPS: Chip[] = [
  { label: "Nuit ambient", kind: "vibe", value: "ambient night sleep" },
  { label: "Café du matin", kind: "vibe", value: "morning coffee bossa" },
  { label: "Pluie & focus", kind: "vibe", value: "rain focus study" },
  { label: "Soul des années 70", kind: "vibe", value: "70s soul funk" },
];

export const COPY = {
  tagline: "Capter le monde, une station à la fois.",
  searchPlaceholder: "Cherche un nom, un genre, une ambiance…",
  vibePrompt: "Décris une ambiance — je trouve les stations.",
  vibeExample: "ex. « jazz manouche pour un souper », « radio acadienne », « ambient pour la nuit »",
  noResults: "Aucune station captée. Essaie d'autres mots ou un chip.",
  searching: "Balayage des ondes…",
  favourites: "Tes ondes",
  noFavourites: "Aucune favorite encore. Touche l'étoile sur une station.",
  connecting: "Connexion…",
  buffering: "Mise en mémoire…",
  deadStream: "Cette onde est muette. Choisis-en une autre.",
  onAir: "EN ONDE",
  off: "SILENCE",
} as const;
