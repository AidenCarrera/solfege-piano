// Keep in sync with the pre-hydration value in globals.css.
export const DEFAULT_THEME_COLOR = "#0f172a";

export const BACKGROUND_SWATCHES = [
  { name: "Midnight", color: DEFAULT_THEME_COLOR },
  { name: "Graphite", color: "#18181b" },
  { name: "Plum", color: "#2a1733" },
  { name: "Forest", color: "#10261f" },
  { name: "Ocean", color: "#0b2638" },
  { name: "Sand", color: "#efe7da" },
  { name: "Paper", color: "#f4f5f7" },
];

export const SOUND_OPTIONS = ["Piano", "Solfege"] as const;
export type SoundType = (typeof SOUND_OPTIONS)[number];

/** Runs from C to C, so the closing C of `endOctave` is included. */
export interface OctaveRange {
  startOctave: number;
  endOctave: number;
}

export const DEFAULT_OCTAVE_RANGE: OctaveRange = {
  startOctave: 3,
  endOctave: 4,
};

export const OCTAVE_RANGES: readonly OctaveRange[] = [
  DEFAULT_OCTAVE_RANGE,
  { startOctave: 3, endOctave: 5 },
  { startOctave: 2, endOctave: 5 },
  { startOctave: 2, endOctave: 6 },
];

/** Solfege samples are only recorded for the C3-C4 octave. */
export const SOLFEGE_OCTAVE_RANGE: OctaveRange = {
  startOctave: 3,
  endOctave: 4,
};

export const SHORT_SCREEN_QUERY = "(max-height: 560px)";

// Exclude the widest, unplayable range on short screens.
export const SHORT_SCREEN_OCTAVE_RANGES = OCTAVE_RANGES.slice(0, 3);
