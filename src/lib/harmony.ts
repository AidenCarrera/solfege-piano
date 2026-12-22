import { mod12 } from "./theory";

const INTERVAL_NAMES = [
  "Unison",
  "Minor 2nd",
  "Major 2nd",
  "Minor 3rd",
  "Major 3rd",
  "Perfect 4th",
  "Tritone",
  "Perfect 5th",
  "Minor 6th",
  "Major 6th",
  "Minor 7th",
  "Major 7th",
  "Octave",
  "Minor 9th",
  "Major 9th",
  "Minor 10th",
  "Major 10th",
  "Perfect 11th",
  "Augmented 11th",
  "Perfect 12th",
  "Minor 13th",
  "Major 13th",
  "Minor 14th",
  "Major 14th",
  "Two octaves",
];

function intervalName(semitones: number): string {
  return (
    INTERVAL_NAMES[semitones] ?? `${INTERVAL_NAMES[semitones % 12]} (compound)`
  );
}

// Keyed by semitones above the root.
const CHORDS: Record<string, { suffix: string; quality: string }> = {
  "0 4 7": { suffix: "", quality: "major" },
  "0 3 7": { suffix: "m", quality: "minor" },
  "0 3 6": { suffix: "dim", quality: "diminished" },
  "0 4 8": { suffix: "aug", quality: "augmented" },
  "0 2 7": { suffix: "sus2", quality: "suspended 2nd" },
  "0 5 7": { suffix: "sus4", quality: "suspended 4th" },
  "0 4 7 10": { suffix: "7", quality: "dominant 7th" },
  "0 4 7 11": { suffix: "maj7", quality: "major 7th" },
  "0 3 7 10": { suffix: "m7", quality: "minor 7th" },
  "0 3 7 11": { suffix: "m(maj7)", quality: "minor-major 7th" },
  "0 3 6 10": { suffix: "m7♭5", quality: "half-diminished 7th" },
  "0 3 6 9": { suffix: "dim7", quality: "diminished 7th" },
  "0 4 7 9": { suffix: "6", quality: "major 6th" },
  "0 3 7 9": { suffix: "m6", quality: "minor 6th" },
  "0 2 4 7": { suffix: "add9", quality: "add 9" },
};

const INVERSIONS = [null, "1st inversion", "2nd inversion", "3rd inversion"];

interface Chord {
  kind: "chord";
  rootPc: number;
  bassPc: number;
  suffix: string;
  quality: string;
  inversion: string | null;
}

type Harmony = Chord | { kind: "interval"; name: string } | { kind: "cluster" };

/** Names the interval or chord formed by two or more MIDI notes. */
export function analyzeHarmony(midiNotes: readonly number[]): Harmony | null {
  if (midiNotes.length < 2) return null;

  const sorted = [...midiNotes].sort((a, b) => a - b);
  const bass = sorted[0]!;
  const span = sorted.at(-1)! - bass;
  const bassPc = mod12(bass);
  const pitchClasses = [...new Set(sorted.map(mod12))];

  if (pitchClasses.length === 1) {
    return { kind: "interval", name: intervalName(span) };
  }

  if (pitchClasses.length === 2) {
    // A doubled dyad reads as its simple interval above the bass.
    const other = pitchClasses.find((pc) => pc !== bassPc)!;
    const semitones = sorted.length === 2 ? span : mod12(other - bassPc);
    return { kind: "interval", name: intervalName(semitones) };
  }

  // Try the bass first so symmetric and ambiguous chords favor root position.
  const roots = [bassPc, ...pitchClasses.filter((pc) => pc !== bassPc)];
  for (const rootPc of roots) {
    const steps = pitchClasses
      .map((pc) => mod12(pc - rootPc))
      .sort((a, b) => a - b);
    const chord = CHORDS[steps.join(" ")];
    if (!chord) continue;

    const inversion = INVERSIONS[steps.indexOf(mod12(bassPc - rootPc))] ?? null;
    return { kind: "chord", rootPc, bassPc, ...chord, inversion };
  }

  return { kind: "cluster" };
}

/** Builds a symbol such as C/E. `spell` names a pitch class. */
export function chordSymbol(
  { rootPc, bassPc, suffix }: Chord,
  spell: (pitchClass: number) => string,
): string {
  const slash = bassPc === rootPc ? "" : `/${spell(bassPc)}`;
  return `${spell(rootPc)}${suffix}${slash}`;
}
