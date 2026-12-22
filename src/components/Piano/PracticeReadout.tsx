import { Check, Ear, X } from "lucide-react";
import type { NoteTheory } from "@/lib/theory";
import type { EarTraining } from "./hooks/useEarTraining";
import { Readout, Syllable } from "./Readout";

interface PracticeReadoutProps {
  practice: EarTraining;
  theoryByName: ReadonlyMap<string, NoteTheory>;
}

/** Walks through the current ear-training round. */
export function PracticeReadout({
  practice,
  theoryByName,
}: PracticeReadoutProps) {
  const { phase, target, guess } = practice.state;
  const targetTheory = target ? theoryByName.get(target) : undefined;
  const guessTheory = guess ? theoryByName.get(guess) : undefined;

  switch (phase) {
    case "prompting":
      return (
        <Readout
          lead={
            <Ear size={22} className="animate-display-pulse text-indigo-300" />
          }
          title="Listen…"
          detail={
            practice.playReference
              ? "First Do, then the mystery note"
              : "Mystery note"
          }
        />
      );
    case "awaiting":
      return (
        <Readout
          lead={<Ear size={22} className="text-indigo-300" />}
          title="Which note was it?"
          detail="Play it back in any octave"
        />
      );
    case "wrong":
      return (
        <Readout
          lead={<X size={22} className="text-red-400" />}
          title={
            <>
              Not quite. You played{" "}
              {guessTheory && (
                <Syllable theory={guessTheory} className="text-[13px]" />
              )}
            </>
          }
          detail="Try again, replay it, or reveal the answer"
        />
      );
    case "correct":
      return (
        <Readout
          lead={targetTheory && <Syllable theory={targetTheory} />}
          title={
            <span className="flex items-center gap-1 text-green-400">
              <Check size={14} strokeWidth={3} /> Correct
            </span>
          }
          detail="Next note coming up…"
        />
      );
    case "revealed":
      return (
        <Readout
          lead={targetTheory && <Syllable theory={targetTheory} />}
          title={`It was ${targetTheory?.syllable}, ${targetTheory?.displayName}`}
          detail="Play it to hear it, then go to the next note"
        />
      );
    default:
      return (
        <Readout
          lead={<Ear size={22} className="text-white/35" />}
          title="Ear training paused"
          detail="Press Next note to continue"
        />
      );
  }
}
