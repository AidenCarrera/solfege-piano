import { useState, type ReactNode } from "react";
import { RotateCcw } from "lucide-react";
import type { NoteTheory } from "@/lib/theory";
import type { EarTraining } from "./hooks/useEarTraining";
import type { PlayerStatus } from "./hooks/useNotePlayer";
import { NotesReadout } from "./NotesReadout";
import { PracticeReadout } from "./PracticeReadout";
import { Readout } from "./Readout";

// Keep the last chord on screen after its keys are released.
function useHeldOrLastNotes(heldNotes: ReadonlySet<string>) {
  const [previous, setPrevious] = useState(heldNotes);
  const [last, setLast] = useState(heldNotes);

  if (heldNotes !== previous) {
    setPrevious(heldNotes);
    const added = [...heldNotes].some((name) => !previous.has(name));
    if (added) setLast(heldNotes);
  }

  return heldNotes.size > 0 ? heldNotes : last;
}

interface PianoDisplayProps {
  heldNotes: ReadonlySet<string>;
  theoryByName: ReadonlyMap<string, NoteTheory>;
  keyLabel: string;
  status: PlayerStatus;
  practice: EarTraining;
}

export function PianoDisplay({
  heldNotes,
  theoryByName,
  keyLabel,
  status,
  practice,
}: PianoDisplayProps) {
  const shownNotes = useHeldOrLastNotes(heldNotes);
  const isPracticing = practice.state.phase !== "idle";
  const { streak } = practice.state.stats;
  const percent = Math.round(status.progress * 100);

  let content: ReactNode;
  if (status.error) {
    content = (
      <div role="alert" className="flex min-w-0 items-center gap-3">
        <span className="truncate text-[13px] text-red-300">
          {status.error}
        </span>
        <button
          type="button"
          onClick={status.retry}
          className="flex shrink-0 items-center gap-1 rounded-md bg-white/10 px-2 py-1 text-xs font-semibold text-white hover:bg-white/20"
        >
          <RotateCcw size={12} /> Retry
        </button>
      </div>
    );
  } else if (status.isLoading) {
    content = (
      <Readout
        title="Loading samples…"
        detail={<span className="font-mono">{percent}%</span>}
      />
    );
  } else if (isPracticing) {
    content = (
      <PracticeReadout practice={practice} theoryByName={theoryByName} />
    );
  } else {
    content = (
      <NotesReadout
        noteNames={shownNotes}
        dim={heldNotes.size === 0}
        theoryByName={theoryByName}
      />
    );
  }

  return (
    <div className="piano-display">
      {isPracticing && streak > 1 ? (
        <span className="col-start-1 hidden justify-self-start rounded-md bg-amber-400/15 px-2 py-1 text-[11px] font-semibold whitespace-nowrap text-amber-300 @xs:block">
          Streak {streak}
        </span>
      ) : (
        <span className="col-start-1 hidden justify-self-start rounded-md bg-white/6 px-2 py-1 text-[11px] font-medium whitespace-nowrap text-white/60 @sm:block">
          <span className="mr-1.5 text-[10px] font-semibold tracking-wider text-white/35 uppercase">
            Key
          </span>
          {keyLabel}
        </span>
      )}

      <div
        className="col-start-2 min-w-0"
        aria-live={isPracticing || status.error ? "polite" : "off"}
      >
        {content}
      </div>

      {status.isLoading && (
        <div
          className="absolute inset-x-0 bottom-0 h-0.5 bg-white/5"
          role="progressbar"
          aria-label="Loading samples"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full bg-indigo-400 transition-[width] duration-150 ease-out"
            style={{ width: `${percent}%` }}
          />
        </div>
      )}
    </div>
  );
}
