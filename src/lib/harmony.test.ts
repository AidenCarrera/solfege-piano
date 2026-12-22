import { describe, expect, it } from "vitest";
import { analyzeHarmony, chordSymbol } from "./harmony";

const C4 = 60;

describe("analyzeHarmony", () => {
  it("ignores single notes", () => {
    expect(analyzeHarmony([])).toBeNull();
    expect(analyzeHarmony([C4])).toBeNull();
  });

  it("names simple, compound, and octave intervals", () => {
    expect(analyzeHarmony([C4, C4 + 7])).toMatchObject({
      kind: "interval",
      name: "Perfect 5th",
    });
    expect(analyzeHarmony([C4 + 4, C4])).toMatchObject({ name: "Major 3rd" });
    expect(analyzeHarmony([C4, C4 + 16])).toMatchObject({
      name: "Major 10th",
    });
    expect(analyzeHarmony([C4, C4 + 12])).toMatchObject({ name: "Octave" });
    expect(analyzeHarmony([C4, C4 + 31])).toMatchObject({
      name: "Perfect 5th (compound)",
    });
  });

  it("reads a doubled dyad as its simple interval", () => {
    expect(analyzeHarmony([48, 55, 60])).toMatchObject({
      kind: "interval",
      name: "Perfect 5th",
    });
  });

  it("recognizes triads and sevenths in any voicing", () => {
    expect(analyzeHarmony([C4, 64, 67])).toMatchObject({
      kind: "chord",
      rootPc: 0,
      quality: "major",
      inversion: null,
    });
    expect(analyzeHarmony([57, 60, 64])).toMatchObject({
      rootPc: 9,
      quality: "minor",
    });
    expect(analyzeHarmony([55, 59, 62, 65])).toMatchObject({
      rootPc: 7,
      suffix: "7",
      quality: "dominant 7th",
    });
  });

  it("names inversions from the bass", () => {
    expect(analyzeHarmony([64, 67, 72])).toMatchObject({
      rootPc: 0,
      bassPc: 4,
      inversion: "1st inversion",
    });
    expect(analyzeHarmony([55, 60, 64])).toMatchObject({
      rootPc: 0,
      inversion: "2nd inversion",
    });
  });

  it("prefers the bass as root for ambiguous chords", () => {
    // A-C-E-G is A minor 7th, not C major 6th, when A is lowest.
    expect(analyzeHarmony([57, 60, 64, 67])).toMatchObject({
      rootPc: 9,
      suffix: "m7",
    });
    expect(analyzeHarmony([C4, 64, 67, 69])).toMatchObject({
      rootPc: 0,
      suffix: "6",
    });
  });

  it("calls anything else a cluster", () => {
    expect(analyzeHarmony([C4, 61, 62])).toEqual({ kind: "cluster" });
  });

  it("builds slash chord symbols from a speller", () => {
    const chord = analyzeHarmony([64, 67, 72]);
    if (chord?.kind !== "chord") throw new Error("expected a chord");
    expect(chordSymbol(chord, (pc) => ({ 0: "C", 4: "E" })[pc]!)).toBe("C/E");
  });
});
