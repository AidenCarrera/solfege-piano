import { useEffect, useEffectEvent, useRef, useState } from "react";
import { isTextEntryTarget } from "@/lib/keyboard";
import type { Note } from "@/lib/note";

interface HeldNotesOptions {
  notes: readonly Note[];
  playNote: (noteName: string, velocity?: number) => void;
  releaseNotes: (noteNames: readonly string[]) => void;
  stopAllNotes: () => void;
}

/** Tracks held keys and the sustain pedal, which together end each note. */
export function useHeldNotes({
  notes,
  playNote,
  releaseNotes,
  stopAllNotes,
}: HeldNotesOptions) {
  const [heldNotes, setHeldNotes] = useState<ReadonlySet<string>>(new Set());
  const [sustainActive, setSustainActive] = useState(false);
  // MIDI messages can arrive faster than React re-renders, so read these refs.
  const heldRef = useRef(heldNotes);
  const sustainRef = useRef(false);

  const updateHeldNotes = (next: ReadonlySet<string>) => {
    heldRef.current = next;
    setHeldNotes(next);
  };

  const pressNote = (noteName: string, velocity?: number) => {
    playNote(noteName, velocity);
    updateHeldNotes(new Set(heldRef.current).add(noteName));
  };

  const releaseNote = (noteName: string) => {
    if (!sustainRef.current) releaseNotes([noteName]);
    const next = new Set(heldRef.current);
    next.delete(noteName);
    updateHeldNotes(next);
  };

  const releaseEverything = () => {
    stopAllNotes();
    updateHeldNotes(new Set());
  };

  const setSustain = (isDown: boolean) => {
    if (sustainRef.current === isDown) return;
    sustainRef.current = isDown;
    setSustainActive(isDown);
    if (isDown) return;

    // Lifting the pedal stops ringing notes but keeps the ones still held.
    const names = notes.map((note) => note.name);
    releaseNotes(names.filter((name) => !heldRef.current.has(name)));
  };

  const toggleSustain = () => setSustain(!sustainRef.current);

  // Space always works the pedal, so it never clicks the focused control or
  // scrolls the page. Browsers click buttons on key up, so claim both events.
  const handleSpace = useEffectEvent((e: KeyboardEvent) => {
    if (e.code !== "Space" || isTextEntryTarget(e.target)) return;
    e.preventDefault();
    if (e.type === "keydown" && !e.repeat) toggleSustain();
  });

  useEffect(() => {
    window.addEventListener("keydown", handleSpace);
    window.addEventListener("keyup", handleSpace);
    return () => {
      window.removeEventListener("keydown", handleSpace);
      window.removeEventListener("keyup", handleSpace);
    };
  }, []);

  return {
    heldNotes,
    pressNote,
    releaseNote,
    releaseEverything,
    sustainActive,
    setSustain,
    toggleSustain,
  };
}
