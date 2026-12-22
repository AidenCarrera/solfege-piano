import { useEffect, useRef } from "react";
import { CircleHelp, X } from "lucide-react";
import { isTextEntryTarget } from "@/lib/keyboard";
import { LOWER_KEY_ROW, UPPER_KEY_ROW } from "@/lib/note";
import type { TheoryContext } from "@/lib/theory";
import { IconButton } from "@/components/ui/controls";
import { KeycapMap } from "./KeycapMap";

function Shortcut({ keyName, action }: { keyName: string; action: string }) {
  return (
    <li className="flex items-center justify-between gap-4 py-1.5">
      <span className="text-ui-muted">{action}</span>
      <kbd className="kbd">{keyName}</kbd>
    </li>
  );
}

function toggleDialog(dialog: HTMLDialogElement | null) {
  if (dialog?.open) dialog.close();
  else dialog?.showModal();
}

export function HelpDialog({ context }: { context: TheoryContext }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key !== "?" || e.repeat || isTextEntryTarget(e.target)) return;
      e.preventDefault();
      toggleDialog(dialogRef.current);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  return (
    <>
      <IconButton
        label="Help and keyboard shortcuts"
        onClick={() => toggleDialog(dialogRef.current)}
      >
        <CircleHelp size={18} />
      </IconButton>

      <dialog
        ref={dialogRef}
        aria-labelledby="help-title"
        onClick={(e) => {
          // Clicks on the backdrop land on the dialog element itself.
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
        className="m-auto max-h-[92svh] w-[min(46rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-ui-border bg-ui-elevated p-0 text-ui-fg shadow-2xl backdrop:bg-black/55 backdrop:backdrop-blur-sm"
      >
        <div className="flex max-h-[92svh] flex-col">
          <header className="flex items-center justify-between border-b border-ui-border px-5 py-3.5">
            <h2 id="help-title" className="text-base font-semibold">
              How to play
            </h2>
            <IconButton
              label="Close"
              onClick={() => dialogRef.current?.close()}
              className="-mr-2"
            >
              <X size={18} />
            </IconButton>
          </header>

          <div className="flex flex-col gap-6 overflow-y-auto px-5 py-5 text-sm leading-relaxed">
            <section className="flex flex-col gap-3">
              <h3 className="font-semibold">Computer keyboard</h3>
              <KeycapMap
                row={LOWER_KEY_ROW}
                context={context}
                label="Bottom rows: C3 to F4"
              />
              <KeycapMap
                row={UPPER_KEY_ROW}
                context={context}
                label="Top rows: C4 to G5"
              />
              <p className="text-xs text-ui-subtle">
                Keys outside the octave range you choose in Settings stay
                silent.
              </p>
            </section>

            <section className="grid gap-6 sm:grid-cols-2">
              <div>
                <h3 className="mb-1 font-semibold">Shortcuts</h3>
                <ul className="divide-y divide-ui-border">
                  <Shortcut keyName="Space" action="Sustain on or off" />
                  <Shortcut keyName="?" action="Show this help" />
                  <Shortcut keyName="Esc" action="Close this help" />
                </ul>
              </div>
              <div>
                <h3 className="mb-1 font-semibold">Mouse, touch & MIDI</h3>
                <p className="text-ui-muted">
                  Drag across the keys for a glissando, or use several fingers
                  for chords. To use a MIDI keyboard, choose Connect in
                  Settings. Key velocity and the sustain pedal both work.
                </p>
              </div>
            </section>

            <section>
              <h3 className="mb-1 font-semibold">Solfege in any key</h3>
              <p className="text-ui-muted">
                Pick a key and scale at the top. The syllables are movable do,
                so the key&rsquo;s tonic is always <strong>Do</strong>. Each
                syllable keeps its color in every key. Minor scales use do-based
                minor: Do Re Me Fa Sol Le Te. Notes outside the scale use their
                usual chromatic names, such as Fi and Te. Dots mark the notes of
                the scale, and the ringed dot is Do. Choose None as the scale to
                turn the colors and dots off.
              </p>
              <p className="mt-2 text-ui-muted">
                The Solfege voice was recorded in C, so the key stays on C while
                it plays.
              </p>
            </section>

            <section>
              <h3 className="mb-1 font-semibold">Ear training</h3>
              <p className="text-ui-muted">
                The Ear Training tab plays Do and then a mystery note from your
                scale. Play the note back in any octave. The display tells you
                how you did and keeps count of your streak.
              </p>
            </section>
          </div>
        </div>
      </dialog>
    </>
  );
}
