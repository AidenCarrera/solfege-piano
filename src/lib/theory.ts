import type { SoundType } from "./config";

interface ScaleDefinition {
  label: string;
  family: "major" | "minor";
  /** Semitones above the tonic. */
  steps: readonly number[];
}

// Declaration order controls the scale picker.
export const SCALES = {
  // Plays like chromatic, but without degree colors or scale dots.
  none: {
    label: "None",
    family: "major",
    steps: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  },
  chromatic: {
    label: "Chromatic",
    family: "major",
    steps: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  },
  major: { label: "Major", family: "major", steps: [0, 2, 4, 5, 7, 9, 11] },
  naturalMinor: {
    label: "Natural minor",
    family: "minor",
    steps: [0, 2, 3, 5, 7, 8, 10],
  },
  harmonicMinor: {
    label: "Harmonic minor",
    family: "minor",
    steps: [0, 2, 3, 5, 7, 8, 11],
  },
  melodicMinor: {
    label: "Melodic minor",
    family: "minor",
    steps: [0, 2, 3, 5, 7, 9, 11],
  },
  dorian: { label: "Dorian", family: "minor", steps: [0, 2, 3, 5, 7, 9, 10] },
  mixolydian: {
    label: "Mixolydian",
    family: "major",
    steps: [0, 2, 4, 5, 7, 9, 10],
  },
  majorPentatonic: {
    label: "Major pentatonic",
    family: "major",
    steps: [0, 2, 4, 7, 9],
  },
  minorPentatonic: {
    label: "Minor pentatonic",
    family: "minor",
    steps: [0, 3, 5, 7, 10],
  },
  blues: { label: "Blues", family: "minor", steps: [0, 3, 5, 6, 7, 10] },
} as const satisfies Record<string, ScaleDefinition>;

export type ScaleId = keyof typeof SCALES;
export const SCALE_IDS = Object.keys(SCALES) as ScaleId[];

export function isScaleId(value: unknown): value is ScaleId {
  return typeof value === "string" && Object.hasOwn(SCALES, value);
}

export const PITCH_CLASSES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as const;

export function mod12(value: number): number {
  return ((value % 12) + 12) % 12;
}

// Syllables by semitones above Do. The recorded Solfege samples use the
// chromatic row. The major row takes the most common tonal names, so its flat
// 7th is Te rather than Li. Do-based minor lowers to Ra, Me, Le, and Te.
const CHROMATIC_SYLLABLES = "Do Di Re Ri Mi Fa Fi Sol Si La Li Ti".split(" ");
const MAJOR_SYLLABLES = "Do Di Re Me Mi Fa Fi Sol Si La Te Ti".split(" ");
const MINOR_SYLLABLES = "Do Ra Re Me Mi Fa Fi Sol Le La Te Ti".split(" ");

const DEGREE_LABELS: Record<string, string> = {
  Do: "1",
  Di: "♯1",
  Ra: "♭2",
  Re: "2",
  Ri: "♯2",
  Me: "♭3",
  Mi: "3",
  Fa: "4",
  Fi: "♯4",
  Sol: "5",
  Si: "♯5",
  Le: "♭6",
  La: "6",
  Li: "♯6",
  Te: "♭7",
  Ti: "7",
};

/**
 * Movable-do syllable for a degree (semitones above the tonic).
 * The Solfege voice always uses the recorded syllables so labels match audio.
 */
export function syllableFor(
  degree: number,
  scale: ScaleId,
  soundType: SoundType,
): string {
  let syllables = MAJOR_SYLLABLES;
  if (soundType === "Solfege" || scale === "chromatic" || scale === "none") {
    syllables = CHROMATIC_SYLLABLES;
  } else if (SCALES[scale].family === "minor") {
    syllables = MINOR_SYLLABLES;
  }
  return syllables[degree]!;
}

// Each degree keeps one hue in every key; altered degrees sit between neighbors.
const DEGREE_HUES = [25, 42, 62, 80, 98, 145, 172, 200, 232, 265, 292, 320];

export function isInScale(degree: number, scale: ScaleId): boolean {
  const steps: readonly number[] = SCALES[scale].steps;
  return steps.includes(mod12(degree));
}

const MAJOR_TONICS = "C D♭ D E♭ E F F♯ G A♭ A B♭ B".split(" ");
const MINOR_TONICS = "C C♯ D E♭ E F F♯ G G♯ A B♭ B".split(" ");

/** Conventional tonic spelling, such as D♭ major but C♯ minor. */
export function tonicName(tonic: number, scale: ScaleId): string {
  const isMinor = SCALES[scale].family === "minor";
  return (isMinor ? MINOR_TONICS : MAJOR_TONICS)[tonic]!;
}

export function keyName(tonic: number, scale: ScaleId): string {
  // Without a scale every note is available, as in chromatic.
  const { label } = SCALES[scale === "none" ? "chromatic" : scale];
  return `${tonicName(tonic, scale)} ${label.toLowerCase()}`;
}

const LETTERS = "CDEFGAB";
const LETTER_PITCH_CLASSES = [0, 2, 4, 5, 7, 9, 11];
const ACCIDENTALS: Record<number, string> = {
  [-1]: "♭",
  0: "",
  1: "♯",
  2: "𝄪",
};

/**
 * Spells a note from its scale degree, so the leading tone of G minor is F♯
 * rather than G♭ even though the key signature uses flats.
 */
function spellNote(
  midi: number,
  tonicLetter: string,
  degreeLabel: string,
): { letter: string; displayName: string } {
  // Fi is a raised 4th and Te a lowered 7th, so the digit gives the letter.
  const letterStep = Number(degreeLabel.at(-1)) - 1;
  const index = (LETTERS.indexOf(tonicLetter) + letterStep) % LETTERS.length;
  let offset = mod12(midi - LETTER_PITCH_CLASSES[index]!);
  if (offset > 6) offset -= 12;

  const letter = `${LETTERS[index]}${ACCIDENTALS[offset]}`;
  // The octave belongs to the letter, so B♯3 sounds like C4.
  const octave = Math.floor((midi - offset) / 12) - 1;
  return { letter, displayName: `${letter}${octave}` };
}

export interface TheoryContext {
  tonic: number;
  scale: ScaleId;
  soundType: SoundType;
}

export interface NoteTheory {
  midi: number;
  syllable: string;
  degreeLabel: string;
  hue: number;
  /** Undefined without a scale, so nothing is tinted by degree. */
  color: string | undefined;
  inScale: boolean;
  isTonic: boolean;
  /** Key-aware letter name, such as B♭ in F major. */
  letter: string;
  /** Letter name with its octave, such as B♭3. */
  displayName: string;
}

export function analyzeNote(
  midi: number,
  { tonic, scale, soundType }: TheoryContext,
): NoteTheory {
  const degree = mod12(midi - tonic);
  const syllable = syllableFor(degree, scale, soundType);
  const degreeLabel = DEGREE_LABELS[syllable]!;
  const hue = DEGREE_HUES[degree]!;
  return {
    midi,
    syllable,
    degreeLabel,
    hue,
    color: scale === "none" ? undefined : `oklch(0.76 0.15 ${hue})`,
    inScale: isInScale(degree, scale),
    isTonic: degree === 0,
    ...spellNote(midi, tonicName(tonic, scale)[0]!, degreeLabel),
  };
}
