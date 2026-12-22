import type { PointerEvent } from "react";
import { motion } from "motion/react";
import { Plus } from "lucide-react";
import type { EffectType } from "@/lib/effects";
import { EffectIcon } from "./EffectIcon";
import { EFFECT_META } from "./effectMeta";

const EFFECT_TYPES = Object.keys(EFFECT_META) as EffectType[];

interface EffectPaletteProps {
  onAdd: (type: EffectType) => void;
  onPointerDown: (type: EffectType, event: PointerEvent) => void;
}

/** The effects that can be clicked, or dragged, into the chain. */
export function EffectPalette({ onAdd, onPointerDown }: EffectPaletteProps) {
  return (
    <div className="mb-2 flex flex-wrap items-center gap-1.5">
      {EFFECT_TYPES.map((type) => (
        <motion.button
          key={type}
          type="button"
          onClick={() => onAdd(type)}
          onPointerDown={(e) => onPointerDown(type, e)}
          // Preserve the pointer stream during touch drags.
          className="flex cursor-grab touch-none items-center gap-1.5 rounded-lg border border-ui-border bg-ui-surface py-1 pr-2.5 pl-1 text-[12px] font-semibold text-ui-fg transition-colors select-none hover:bg-ui-surface-hover active:cursor-grabbing"
          title={`${EFFECT_META[type].description}. Click to add, or drag into the chain.`}
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.95 }}
          transition={{ type: "spring", stiffness: 500, damping: 25 }}
        >
          <EffectIcon type={type} />
          <span>{type}</span>
          <Plus size={12} className="text-ui-subtle" aria-hidden="true" />
        </motion.button>
      ))}
    </div>
  );
}
