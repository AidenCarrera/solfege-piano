import { useEffect, useEffectEvent, useRef } from "react";
import type { Note } from "@/lib/note";
import { isTextEntryTarget, blurFocusedControl } from "@/lib/keyboard";
import { usePageInactive } from "./usePageInactive";

/** Plays notes from the computer keyboard. */
export function useKeyboardControls(
  notes: readonly Note[],
  pressNote: (noteName: string) => void,
  releaseNote: (noteName: string) => void,
) {
  // Held note names by physical key. `code` stays the same when Shift changes
  // the character between key down and key up, so releases are never missed.
  const pressedKeys = useRef(new Map<string, string>());

  const isHeld = (noteName: string) =>
    [...pressedKeys.current.values()].includes(noteName);

  const handleKeyDown = useEffectEvent((e: KeyboardEvent) => {
    const hasModifier = e.metaKey || e.altKey || e.ctrlKey;
    if (hasModifier || isTextEntryTarget(e.target)) return;

    const character = e.key.toLowerCase();
    const note = notes.find(({ shortcuts }) => shortcuts.includes(character));
    if (!note) return;

    e.preventDefault();
    if (e.repeat || pressedKeys.current.has(e.code)) return;

    // Two keys can share a note, which then sounds until both are released.
    if (!isHeld(note.name)) pressNote(note.name);
    pressedKeys.current.set(e.code, note.name);
    blurFocusedControl();
  });

  const handleKeyUp = useEffectEvent((e: KeyboardEvent) => {
    const noteName = pressedKeys.current.get(e.code);
    if (!noteName) return;

    pressedKeys.current.delete(e.code);
    if (!isHeld(noteName)) releaseNote(noteName);
  });

  const releasePressedKeys = () => {
    const noteNames = new Set(pressedKeys.current.values());
    pressedKeys.current.clear();
    noteNames.forEach((noteName) => releaseNote(noteName));
  };

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, []);

  usePageInactive(releasePressedKeys);

  // Release keys on unmount and when the octave range changes.
  const handleNotesReplaced = useEffectEvent(releasePressedKeys);
  useEffect(() => () => handleNotesReplaced(), [notes]);
}
