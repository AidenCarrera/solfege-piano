import { useEffect, useEffectEvent, useRef, type MouseEvent } from "react";
import { blurFocusedControl, noteNameOf } from "@/lib/keyboard";
import { usePageInactive } from "./usePageInactive";

/**
 * Plays notes from the mouse, including glissandos across held keys.
 * Returns handlers for the element that contains the keys.
 */
export function useMouseControls(
  pressNote: (noteName: string) => void,
  releaseNote: (noteName: string) => void,
) {
  const isMouseDown = useRef(false);
  const currentNote = useRef<string | null>(null);

  const releaseCurrentNote = () => {
    if (currentNote.current) releaseNote(currentNote.current);
    currentNote.current = null;
  };

  const releaseMouse = () => {
    isMouseDown.current = false;
    releaseCurrentNote();
  };

  const onMouseOver = (e: MouseEvent) => {
    const noteName = noteNameOf(e.target);
    if (!isMouseDown.current || !noteName) return;
    if (noteName === currentNote.current) return;

    releaseCurrentNote();
    pressNote(noteName);
    currentNote.current = noteName;
  };

  const onMouseDown = (e: MouseEvent) => {
    isMouseDown.current = true;
    onMouseOver(e);
    e.preventDefault();
    blurFocusedControl();
  };

  // On window, so letting go outside the keyboard also ends the note.
  const handleMouseUp = useEffectEvent(releaseMouse);
  useEffect(() => {
    window.addEventListener("mouseup", handleMouseUp);
    return () => window.removeEventListener("mouseup", handleMouseUp);
  }, []);

  usePageInactive(releaseMouse);

  return { onMouseDown, onMouseOver };
}
