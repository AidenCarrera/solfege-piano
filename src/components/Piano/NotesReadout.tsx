import { Ear } from "lucide-react";
import { analyzeHarmony, chordSymbol } from "@/lib/harmony";
import { mod12, type NoteTheory } from "@/lib/theory";
import { Readout, Syllable } from "./Readout";

interface NotesReadoutProps {
  noteNames: ReadonlySet<string>;
  dim: boolean;
  theoryByName: ReadonlyMap<string, NoteTheory>;
}

/** Names a note, interval, or chord. */
export function NotesReadout({
  noteNames,
  dim,
  theoryByName,
}: NotesReadoutProps) {
  const theories = [...noteNames]
    .map((name) => theoryByName.get(name))
    .filter((theory) => theory !== undefined)
    .sort((a, b) => a.midi - b.midi);
  const [first] = theories;

  if (!first) {
    return (
      <Readout
        lead={<Ear size={22} className="text-white/35" />}
        title="Play a key to see its solfege"
        detail="Keyboard, mouse, touch, or MIDI"
      />
    );
  }

  if (theories.length === 1) {
    return (
      <Readout
        dim={dim}
        lead={<Syllable theory={first} />}
        title={<span className="font-mono">{first.displayName}</span>}
        detail={
          first.isTonic
            ? "Tonic"
            : `Degree ${first.degreeLabel}${first.inScale ? "" : " · outside the scale"}`
        }
      />
    );
  }

  const harmony = analyzeHarmony(theories.map((theory) => theory.midi));
  const syllables = (
    <span className="flex gap-1.5">
      {theories.map((theory) => (
        <Syllable key={theory.midi} theory={theory} className="text-[13px]" />
      ))}
    </span>
  );

  if (harmony?.kind === "chord") {
    // Spell the chord with the same letters as its keys.
    const letters = new Map(
      theories.map((theory) => [mod12(theory.midi), theory.letter]),
    );
    const spell = (pitchClass: number) => letters.get(pitchClass)!;
    return (
      <Readout
        dim={dim}
        lead={
          <span className="font-semibold text-white">
            {chordSymbol(harmony, spell)}
          </span>
        }
        title={`${spell(harmony.rootPc)} ${harmony.quality}${
          harmony.inversion ? ` · ${harmony.inversion}` : ""
        }`}
        detail={syllables}
      />
    );
  }

  return (
    <Readout
      dim={dim}
      lead={syllables}
      title={
        harmony?.kind === "interval" ? harmony.name : `${theories.length} notes`
      }
      detail={
        <span className="font-mono">
          {theories.map((theory) => theory.displayName).join(" · ")}
        </span>
      }
    />
  );
}
