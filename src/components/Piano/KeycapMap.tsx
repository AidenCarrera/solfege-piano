import { isSharp } from "@/lib/note";
import { analyzeNote, type TheoryContext } from "@/lib/theory";

interface Keycap {
  shortcut: string;
  midi: number;
}

function Cap({ cap, context }: { cap: Keycap; context: TheoryContext }) {
  const theory = analyzeNote(cap.midi, context);
  const black = isSharp(cap.midi);
  return (
    <div
      className={`flex h-12 w-9 shrink-0 flex-col items-center justify-center rounded-md border border-b-3 text-center sm:w-10 ${
        black
          ? "border-zinc-950 bg-zinc-800 text-white"
          : "border-zinc-300 bg-white text-zinc-800"
      }`}
    >
      <span className="font-mono text-[13px] leading-none font-semibold">
        {cap.shortcut.toUpperCase()}
      </span>
      <span
        className="mt-1 text-[10px] leading-none font-semibold"
        style={{ color: theory.color }}
      >
        {theory.syllable}
      </span>
      <span
        className={`mt-0.5 text-[9px] leading-none ${black ? "text-white/55" : "text-zinc-500"}`}
      >
        {theory.displayName}
      </span>
    </div>
  );
}

interface KeycapMapProps {
  row: { keys: string; startMidi: number };
  context: TheoryContext;
  label: string;
}

/** Draws a row of computer keys as the piano keys they play. */
export function KeycapMap({ row, context, label }: KeycapMapProps) {
  const caps = [...row.keys].map((shortcut, index) => ({
    shortcut,
    midi: row.startMidi + index,
  }));
  const whites = caps.filter((cap) => !isSharp(cap.midi));

  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="text-xs font-medium text-ui-muted">
        {label}
      </figcaption>
      <div className="overflow-x-auto pb-1">
        <div className="flex w-max flex-col gap-1">
          {/* Offset by half a key so black keys sit between white keys. */}
          <div className="flex gap-1 pl-5 sm:pl-5.5">
            {whites.slice(0, -1).map((white) => {
              const next = caps.find((cap) => cap.midi === white.midi + 1);
              return next && isSharp(next.midi) ? (
                <Cap key={next.midi} cap={next} context={context} />
              ) : (
                <div key={white.midi} className="w-9 shrink-0 sm:w-10" />
              );
            })}
          </div>
          <div className="flex gap-1">
            {whites.map((cap) => (
              <Cap key={cap.midi} cap={cap} context={context} />
            ))}
          </div>
        </div>
      </div>
    </figure>
  );
}
