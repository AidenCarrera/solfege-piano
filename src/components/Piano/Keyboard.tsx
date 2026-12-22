import { keyFeedback, type EarTrainingState } from "@/lib/earTraining";
import type { Note } from "@/lib/note";
import type { NoteTheory } from "@/lib/theory";
import { useMouseControls } from "./hooks/useMouseControls";
import { useSettings } from "./hooks/useSettings";
import { useTouchControls } from "./hooks/useTouchControls";
import { PianoKey } from "./PianoKey";

interface KeyboardProps {
  notes: readonly Note[];
  theoryByName: ReadonlyMap<string, NoteTheory>;
  heldNotes: ReadonlySet<string>;
  practice: EarTrainingState;
  pressNote: (noteName: string) => void;
  releaseNote: (noteName: string) => void;
}

/** The on-screen keys, played with the mouse or by touch. */
export function Keyboard({
  notes,
  theoryByName,
  heldNotes,
  practice,
  pressNote,
  releaseNote,
}: KeyboardProps) {
  const settings = useSettings();
  const keyboardRef = useTouchControls(pressNote, releaseNote);
  const mouseHandlers = useMouseControls(pressNote, releaseNote);
  const feedback = keyFeedback(practice);

  return (
    <div
      ref={keyboardRef}
      {...mouseHandlers}
      className="relative flex transform-gpu backface-hidden"
    >
      {notes.map((note) => {
        const hasFeedback = feedback?.noteName === note.name;
        return (
          <PianoKey
            key={note.name}
            note={note}
            theory={theoryByName.get(note.name)!}
            isActive={heldNotes.has(note.name)}
            showShortcut={settings.labelsEnabled}
            showSolfege={settings.solfegeEnabled}
            showNoteName={settings.noteNamesEnabled}
            showScale={settings.scale !== "chromatic"}
            feedback={hasFeedback ? feedback.kind : undefined}
            feedbackToken={hasFeedback ? practice.attempt : undefined}
          />
        );
      })}
    </div>
  );
}
