import type { ReactNode } from "react";
import type { NoteTheory } from "@/lib/theory";

export function Syllable({
  theory,
  className = "",
}: {
  theory: NoteTheory;
  className?: string;
}) {
  return (
    <span
      className={`display-glow font-semibold ${className}`}
      style={{ color: theory.color }}
    >
      {theory.syllable}
    </span>
  );
}

export function Readout({
  lead,
  title,
  detail,
  dim = false,
}: {
  lead?: ReactNode;
  title: ReactNode;
  detail?: ReactNode;
  dim?: boolean;
}) {
  return (
    <div
      className={`flex min-w-0 items-center gap-3 transition-opacity duration-300 ${
        dim ? "opacity-55" : ""
      }`}
    >
      {lead && <div className="shrink-0 text-2xl leading-none">{lead}</div>}
      <div className="min-w-0">
        <div className="truncate text-[13px] leading-tight font-medium text-white/90">
          {title}
        </div>
        {detail && (
          <div className="truncate text-[11px] leading-tight text-white/50">
            {detail}
          </div>
        )}
      </div>
    </div>
  );
}
