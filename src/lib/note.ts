export interface Note {
  /** Sample filename, such as `Cs4`. */
  name: string;
  /** MIDI note number, where C4 is 60. */
  midi: number;
  isSharp: boolean;
  /** Shortcut shown on the piano key, or "" for none. */
  shortcut: string;
  /** Every computer key that plays this note. */
  shortcuts: string[];
  spokenName: string;
}

/** Computer keys that play consecutive semitones, like two stacked pianos. */
export const LOWER_KEY_ROW = { keys: "zsxdcvgbhnjm,l.;/'", startMidi: 48 };
export const UPPER_KEY_ROW = { keys: "q2w3er5t6y7ui9o0p[=]", startMidi: 60 };

const HIGHEST_LABELLED_MIDI = 72;

// Sample filenames spell sharps with "s".
const PITCHES = "C Cs D Ds E F Fs G Gs A As B".split(" ");

export function isSharp(midi: number): boolean {
  return PITCHES[midi % 12]!.endsWith("s");
}

/** Lists every note from C to C, both ends included. */
export function generateNotes(startOctave: number, endOctave: number): Note[] {
  const firstMidi = (startOctave + 1) * 12;
  const count = (endOctave - startOctave) * 12 + 1;

  return Array.from({ length: count }, (_, index) => {
    const midi = firstMidi + index;
    const octave = Math.floor(midi / 12) - 1;
    const pitch = PITCHES[midi % 12]!;
    const shortcuts = [UPPER_KEY_ROW, LOWER_KEY_ROW]
      .map(({ keys, startMidi }) => keys[midi - startMidi])
      .filter((key) => key !== undefined);

    return {
      name: `${pitch}${octave}`,
      midi,
      isSharp: isSharp(midi),
      shortcut: midi <= HIGHEST_LABELLED_MIDI ? (shortcuts[0] ?? "") : "",
      shortcuts,
      spokenName: `${pitch[0]}${isSharp(midi) ? " sharp" : ""} ${octave}`,
    };
  });
}
