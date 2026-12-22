import { memo, type CSSProperties } from "react";
import type { KeyFeedback } from "@/lib/earTraining";
import type { Note } from "@/lib/note";
import type { NoteTheory } from "@/lib/theory";

interface PianoKeyProps {
  note: Note;
  theory: NoteTheory;
  isActive: boolean;
  showShortcut: boolean;
  showSolfege: boolean;
  showNoteName: boolean;
  /** Mark every scale tone, not just Do. */
  showScale: boolean;
  feedback: KeyFeedback["kind"] | undefined;
  /** Changes per answer so the same feedback can replay. */
  feedbackToken: number | undefined;
}

// The compiler caches the list of keys as a whole, so without memo every note
// would re-render every key.
export const PianoKey = memo(function PianoKey({
  note,
  theory,
  isActive,
  showShortcut,
  showSolfege,
  showNoteName,
  showScale,
  feedback,
  feedbackToken,
}: PianoKeyProps) {
  const black = note.isSharp;
  const showDot =
    theory.color && (theory.isTonic || (showScale && theory.inScale));
  // Only Cs carry the octave, like the labels on a real keyboard.
  const noteName = theory.letter === "C" ? theory.displayName : theory.letter;
  const dim = showScale && !theory.inScale;
  const shortcuts = note.shortcuts.map((key) => key.toUpperCase()).join(" or ");

  return (
    <button
      type="button"
      className={`piano-key relative transform-gpu ${
        black
          ? // Negative margins cancel the width, centering the key on a gap.
            "piano-key-black -top-px z-20 -mx-5 h-40 w-10"
          : "piano-key-white h-64 w-16"
      } ${isActive ? "is-active" : ""}`}
      style={
        {
          "--deg-h": theory.hue,
          "--deg-tint": theory.color ? 1 : 0,
        } as CSSProperties
      }
      data-note-name={note.name}
      // Keyboard shortcuts avoid a tab stop for every piano key.
      tabIndex={-1}
      aria-label={`${note.spokenName}, ${theory.syllable}${
        shortcuts && `, shortcuts ${shortcuts}`
      }`}
      aria-pressed={isActive}
    >
      <span
        className={`pointer-events-none absolute inset-x-0 flex flex-col items-center ${
          black ? "bottom-3 gap-1" : "bottom-4 gap-1.5"
        }`}
      >
        {showDot && (
          <span
            className={`scale-dot ${theory.isTonic ? "is-tonic" : ""} ${black ? "mb-0.5" : "mb-1"}`}
          />
        )}

        {showSolfege && (
          <span
            className={`leading-none font-semibold transition-opacity ${
              black ? "text-[11px] text-white/90" : "text-[15px] text-zinc-800"
            } ${dim ? "opacity-45" : ""}`}
          >
            {theory.syllable}
          </span>
        )}

        {showNoteName && (
          <span
            className={`leading-none font-medium ${
              black ? "text-[9px] text-white/55" : "text-[11px] text-zinc-500"
            } ${dim ? "opacity-60" : ""}`}
          >
            {noteName}
          </span>
        )}

        {showShortcut && note.shortcut && (
          <span
            className={`shortcut-cap mt-0.5 border ${
              black
                ? "border-white/15 text-white/60"
                : "border-zinc-300 bg-black/3 text-zinc-500"
            }`}
          >
            {note.shortcut.toUpperCase()}
          </span>
        )}
      </span>

      {feedback && (
        <span
          key={`${feedback}-${feedbackToken}`}
          aria-hidden="true"
          className={`key-flash key-flash-${feedback}`}
        />
      )}
    </button>
  );
});
