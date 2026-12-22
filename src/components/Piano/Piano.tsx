"use client";

import { useMemo } from "react";
import { PIANO_SCALE } from "@/lib/fitScale";
import { generateNotes } from "@/lib/note";
import type { PianoSettings } from "@/lib/settings";
import { analyzeNote, keyName } from "@/lib/theory";

import { useEarTraining } from "./hooks/useEarTraining";
import { useFitScale } from "./hooks/useFitScale";
import { useHeldNotes } from "./hooks/useHeldNotes";
import { useKeyboardControls } from "./hooks/useKeyboardControls";
import { useMidiInput } from "./hooks/useMidiInput";
import { useNotePlayer } from "./hooks/useNotePlayer";
import { usePageInactive } from "./hooks/usePageInactive";
import {
  resetSettings,
  updateSettings,
  useSettings,
} from "./hooks/useSettings";
import { useThemeTokens } from "./hooks/useThemeTokens";

import { Cabinet } from "./Cabinet";
import { ControlPanel } from "./ControlPanel";
import { EarTrainingTab } from "./EarTrainingTab";
import { Keyboard } from "./Keyboard";
import { PianoDisplay } from "./PianoDisplay";
import { SettingsTab } from "./SettingsTab";
import { SustainButton } from "./SustainButton";
import { TopBar } from "./TopBar";

export function Piano() {
  const settings = useSettings();
  const { startOctave, endOctave, scale, soundType } = settings;
  // The Solfege voice is recorded in C, so its syllables are fixed.
  const tonic = soundType === "Solfege" ? 0 : settings.tonic;
  const keyLabel = keyName(tonic, scale);
  useThemeTokens(settings.bgColor);

  // Memoized by hand because the compiler cannot cache values that live across
  // hook calls. New notes reload the samples; new theory re-renders every key.
  const notes = useMemo(
    () => generateNotes(startOctave, endOctave),
    [startOctave, endOctave],
  );
  const theoryByName = useMemo(() => {
    const context = { tonic, scale, soundType };
    return new Map(
      notes.map((note) => [note.name, analyzeNote(note.midi, context)]),
    );
  }, [notes, tonic, scale, soundType]);

  const { status, playNote, releaseNotes, stopAllNotes } = useNotePlayer({
    notes,
    soundType,
    volume: settings.volume,
    effectChain: settings.effectChain,
  });
  const held = useHeldNotes({ notes, playNote, releaseNotes, stopAllNotes });
  const practice = useEarTraining({
    notes,
    tonic,
    scale,
    playNote,
    releaseNotes,
  });

  const { releaseNote } = held;
  const pressNote = (noteName: string, velocity?: number) => {
    held.pressNote(noteName, velocity);
    practice.handleNote(noteName);
  };

  useKeyboardControls(notes, pressNote, releaseNote);
  const midi = useMidiInput(notes, pressNote, releaseNote, held.setSustain);
  usePageInactive(held.releaseEverything);

  // Practice rounds depend on these settings, so changing one pauses the round.
  const changeKeyboard = (patch: Partial<PianoSettings>) => {
    practice.pause();
    updateSettings(patch);
  };

  const { fit, viewportRef, headerRef, ...cabinetRefs } = useFitScale();
  const pianoScale = settings.pianoScale ?? fit?.scale ?? PIANO_SCALE.DEFAULT;
  // A load failure still needs the display's Retry button.
  const showRail = settings.displayEnabled || status.error !== null;

  return (
    // Safe centering keeps the top visible when content exceeds the viewport.
    <main className="relative flex grow flex-col items-center justify-center-safe select-none">
      {/* Stable viewport probe for keyboard fit calculations. */}
      <div
        ref={viewportRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-svh"
      />
      <div
        ref={headerRef}
        className="flex w-full shrink-0 flex-col items-center gap-3 px-3 pt-3 sm:px-5 sm:pt-4"
      >
        <TopBar
          context={{ tonic, scale, soundType }}
          onChange={changeKeyboard}
          midiDevices={midi.devices}
        />
        <ControlPanel
          settingsTab={
            <SettingsTab
              midi={midi}
              pianoScale={pianoScale}
              onKeyboardChange={changeKeyboard}
            />
          }
          earTrainingTab={
            <EarTrainingTab
              practice={practice}
              isReady={status.isReady}
              keyLabel={keyLabel}
            />
          }
          isPracticing={practice.state.phase !== "idle"}
          onReset={() => {
            practice.pause();
            resetSettings();
          }}
        />
      </div>

      <Cabinet
        {...cabinetRefs}
        fit={fit}
        scale={pianoScale}
        rail={
          showRail && (
            <>
              <PianoDisplay
                heldNotes={held.heldNotes}
                theoryByName={theoryByName}
                keyLabel={keyLabel}
                status={status}
                practice={practice}
              />
              <SustainButton
                isActive={held.sustainActive}
                onToggle={held.toggleSustain}
              />
            </>
          )
        }
      >
        <Keyboard
          notes={notes}
          theoryByName={theoryByName}
          heldNotes={held.heldNotes}
          practice={practice.state}
          pressNote={pressNote}
          releaseNote={releaseNote}
        />
      </Cabinet>
    </main>
  );
}
