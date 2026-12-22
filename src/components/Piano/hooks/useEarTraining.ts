import { useEffect, useRef, useState } from "react";
import type { Note } from "@/lib/note";
import {
  IDLE_STATE,
  answer,
  beginRound,
  isRoundOpen,
  pickTarget,
  reveal,
  type EarTrainingState,
} from "@/lib/earTraining";
import { isInScale, type ScaleId } from "@/lib/theory";

const REFERENCE_MS = 650;
const GAP_MS = 250;
const TARGET_MS = 1000;
const NEXT_ROUND_DELAY_MS = 1100;

interface EarTrainingOptions {
  notes: readonly Note[];
  /** Pitch class of Do. */
  tonic: number;
  scale: ScaleId;
  playNote: (noteName: string) => void;
  releaseNotes: (noteNames: readonly string[]) => void;
}

// Play Do from the octave nearest the target so the reference stays in range.
function nearestTonic(notes: readonly Note[], target: Note, tonic: number) {
  const distance = (note: Note) => Math.abs(note.midi - target.midi);
  return notes
    .filter((note) => note.midi % 12 === tonic)
    .reduce((nearest, note) =>
      distance(note) < distance(nearest) ? note : nearest,
    );
}

export function useEarTraining(options: EarTrainingOptions) {
  const [state, setState] = useState(IDLE_STATE);
  const [playReference, setPlayReference] = useState(true);
  const candidates = options.notes.filter((note) =>
    isInScale(note.midi - options.tonic, options.scale),
  );

  // Answers can arrive before React re-renders, and timers outlive a render.
  const stateRef = useRef(state);
  const latest = useRef({ ...options, candidates, playReference });
  useEffect(() => {
    latest.current = { ...options, candidates, playReference };
  });

  const commit = (next: EarTrainingState) => {
    stateRef.current = next;
    setState(next);
  };

  const timers = useRef<number[]>([]);
  const clearTimers = () => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
  };
  const schedule = (callback: () => void, delay: number) => {
    timers.current.push(window.setTimeout(callback, delay));
  };
  useEffect(() => clearTimers, []);

  const findNote = (noteName: string | null) =>
    latest.current.notes.find((note) => note.name === noteName);

  const playPrompt = (targetName: string) => {
    clearTimers();
    const target = findNote(targetName);
    if (!target) return;

    const { notes, tonic, playNote, releaseNotes } = latest.current;
    let start = 0;
    if (latest.current.playReference) {
      const reference = nearestTonic(notes, target, tonic);
      schedule(() => playNote(reference.name), start);
      schedule(() => releaseNotes([reference.name]), start + REFERENCE_MS);
      start += REFERENCE_MS + GAP_MS;
    }

    schedule(() => playNote(target.name), start);
    schedule(() => {
      releaseNotes([target.name]);
      if (stateRef.current.phase === "prompting") {
        commit({ ...stateRef.current, phase: "awaiting" });
      }
    }, start + TARGET_MS);
  };

  const nextRound = () => {
    const names = latest.current.candidates.map((note) => note.name);
    const target = pickTarget(names, stateRef.current.target);
    if (!target) return;
    commit(beginRound(stateRef.current, target));
    playPrompt(target);
  };

  return {
    state,
    candidateCount: candidates.length,
    playReference,
    setPlayReference,
    nextRound,

    start: () => {
      commit({ ...IDLE_STATE, phase: "ready" });
      nextRound();
    },

    stop: () => {
      clearTimers();
      commit(IDLE_STATE);
    },

    replay: () => {
      const { target } = stateRef.current;
      if (!target) return;
      if (isRoundOpen(stateRef.current)) {
        commit({ ...stateRef.current, phase: "prompting" });
      }
      playPrompt(target);
    },

    reveal: () => {
      clearTimers();
      commit(reveal(stateRef.current));
    },

    /** Pauses the round when the keyboard, key, or sound changes. */
    pause: () => {
      clearTimers();
      if (stateRef.current.phase === "idle") return;
      commit({
        ...stateRef.current,
        phase: "ready",
        target: null,
        guess: null,
      });
    },

    handleNote: (noteName: string) => {
      const guess = findNote(noteName);
      const target = findNote(stateRef.current.target);
      if (!guess || !target || !isRoundOpen(stateRef.current)) return;

      commit(answer(stateRef.current, guess.name, guess.midi, target.midi));
      if (stateRef.current.phase === "correct") {
        clearTimers();
        schedule(nextRound, NEXT_ROUND_DELAY_MS);
      }
    },
  };
}

export type EarTraining = ReturnType<typeof useEarTraining>;
