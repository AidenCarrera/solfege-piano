import { GripVertical } from "lucide-react";
import type { EffectType } from "@/lib/effects";
import { EffectIcon } from "./EffectIcon";
import { EFFECT_META } from "./effectMeta";

const OFFSET_Y_PX = 20;

interface GhostCardProps {
  type: EffectType;
  x: number;
  y: number;
}

/** Follows the pointer while a new effect is dragged from the palette. */
export function GhostCard({ type, x, y }: GhostCardProps) {
  const { color, glow } = EFFECT_META[type];
  return (
    <div
      className="pointer-events-none fixed z-9999 w-42 overflow-hidden rounded-xl border border-accent-base/70 bg-[rgb(20_20_35/0.95)] text-white/90 opacity-92 sm:w-50"
      style={{
        left: x,
        top: y - OFFSET_Y_PX,
        transform: "translateX(-50%) rotate(3deg) scale(1.05)",
        boxShadow: `0 20px 60px ${glow}`,
      }}
    >
      <div className={`h-1 w-full bg-linear-to-r ${color}`} />
      <div className="flex items-center gap-1.5 px-2.5 py-1.5">
        <GripVertical size={12} className="text-white/40" />
        <EffectIcon type={type} />
        <span className="flex-1 truncate text-[13px] font-semibold">
          {type}
        </span>
      </div>
      <div className="px-2.5 pb-2.5">
        <div className="mb-2 h-0.5 rounded-full bg-white/7" />
        <div className="flex flex-col gap-1.5 opacity-40">
          <div className="h-4 w-3/4 rounded bg-white/10" />
          <div className="h-4 w-9/10 rounded bg-white/10" />
          <div className="h-4 w-[105%] rounded bg-white/10" />
        </div>
      </div>
    </div>
  );
}
