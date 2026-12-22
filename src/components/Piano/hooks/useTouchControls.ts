import { useEffect, useEffectEvent, useRef } from "react";
import { blurFocusedControl, noteNameOf } from "@/lib/keyboard";

/** Plays notes from every finger touching the keyboard element. */
export function useTouchControls(
  pressNote: (noteName: string) => void,
  releaseNote: (noteName: string) => void,
) {
  const keyboardRef = useRef<HTMLDivElement>(null);
  const activeTouches = useRef(new Map<number, string>());

  const releaseTouch = (touchId: number) => {
    const noteName = activeTouches.current.get(touchId);
    if (!noteName) return;

    activeTouches.current.delete(touchId);
    // A note ends only after every finger leaves it.
    const stillHeld = [...activeTouches.current.values()].includes(noteName);
    if (!stillHeld) releaseNote(noteName);
  };

  const pressTouch = (touchId: number, noteName: string) => {
    releaseTouch(touchId);
    activeTouches.current.set(touchId, noteName);
    pressNote(noteName);
  };

  const handleTouchStart = useEffectEvent((e: TouchEvent) => {
    let startedNote = false;
    for (const touch of Array.from(e.changedTouches)) {
      const noteName = noteNameOf(touch.target);
      if (!noteName) continue;
      pressTouch(touch.identifier, noteName);
      startedNote = true;
    }
    if (!startedNote) return;

    // Prevent the browser from replaying the touch as a mouse press.
    e.preventDefault();
    blurFocusedControl();
  });

  // Touch targets do not update during a drag, so hit-test the current point.
  const handleTouchMove = useEffectEvent((e: TouchEvent) => {
    if (activeTouches.current.size === 0) return;
    e.preventDefault();

    for (const { identifier, clientX, clientY } of Array.from(e.touches)) {
      const noteName = noteNameOf(document.elementFromPoint(clientX, clientY));
      if (!noteName) continue;
      if (activeTouches.current.get(identifier) === noteName) continue;
      pressTouch(identifier, noteName);
    }
  });

  const handleTouchEnd = useEffectEvent((e: TouchEvent) => {
    Array.from(e.changedTouches).forEach((touch) => {
      releaseTouch(touch.identifier);
    });
  });

  const releaseAllTouches = useEffectEvent(() => {
    [...activeTouches.current.keys()].forEach(releaseTouch);
  });

  useEffect(() => {
    const keyboard = keyboardRef.current;
    if (!keyboard) return;

    // Only non-passive native listeners may call preventDefault.
    const options = { passive: false };
    keyboard.addEventListener("touchstart", handleTouchStart, options);
    keyboard.addEventListener("touchmove", handleTouchMove, options);
    keyboard.addEventListener("touchend", handleTouchEnd);
    keyboard.addEventListener("touchcancel", handleTouchEnd);
    return () => {
      keyboard.removeEventListener("touchstart", handleTouchStart);
      keyboard.removeEventListener("touchmove", handleTouchMove);
      keyboard.removeEventListener("touchend", handleTouchEnd);
      keyboard.removeEventListener("touchcancel", handleTouchEnd);
      releaseAllTouches();
    };
  }, []);

  return keyboardRef;
}
