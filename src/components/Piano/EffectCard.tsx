import { motion, Reorder, useDragControls } from "motion/react";
import { GripVertical, Power, Trash2 } from "lucide-react";
import type { EffectNode } from "@/lib/effects";
import { Slider } from "@/components/ui/controls";
import {
  EFFECT_MODES,
  EFFECT_PARAM_SLIDERS,
  type ParamSliderSpec,
} from "./effectControls";
import { EffectIcon } from "./EffectIcon";
import { EFFECT_META } from "./effectMeta";

function ParamSlider({
  id,
  spec,
  value,
  onChange,
}: {
  id: string;
  spec: ParamSliderSpec;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="flex flex-col">
      <div className="flex h-4 items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="truncate text-[11px] leading-none font-medium"
        >
          {spec.label}
        </label>
        <span className="rounded bg-ui-surface px-1 py-px font-mono text-[10px] leading-none tabular-nums">
          {spec.format(value)}
        </span>
      </div>
      <Slider
        id={id}
        // Touch keeps the taller global hit target.
        className="pointer-fine:h-4"
        min={spec.min}
        max={spec.max}
        step={spec.step}
        value={value}
        onChange={onChange}
        aria-valuetext={spec.format(value)}
      />
    </div>
  );
}

interface EffectCardProps {
  effect: EffectNode;
  onChange: (effect: EffectNode) => void;
  onRemove: () => void;
}

export function EffectCard({ effect, onChange, onRemove }: EffectCardProps) {
  const dragControls = useDragControls();
  const { id, type, enabled } = effect;
  const { color, glow } = EFFECT_META[type];
  const modes = EFFECT_MODES[type];
  const { mode, ...values } = effect.params;
  const sliders = EFFECT_PARAM_SLIDERS[type].filter(
    (spec) => !spec.modes || spec.modes.includes(mode),
  );

  const setParam = (field: string, value: string | number) => {
    // TypeScript loses the effect-to-params correlation in the union.
    const params = { ...effect.params, [field]: value };
    onChange({ ...effect, params } as EffectNode);
  };

  return (
    <Reorder.Item
      value={effect}
      dragListener={false}
      dragControls={dragControls}
      as="div"
      className="w-42 shrink-0 sm:w-50"
      initial={{ opacity: 0, scale: 0.85, x: -20 }}
      animate={{ opacity: enabled ? 1 : 0.45, scale: 1, x: 0 }}
      exit={{ opacity: 0, scale: 0.8, x: 20 }}
      transition={{ type: "spring", stiffness: 400, damping: 30 }}
      whileDrag={{
        scale: 1.05,
        zIndex: 50,
        boxShadow: `0 20px 60px ${glow}, 0 0 0 2px rgba(99,102,241,0.7)`,
      }}
    >
      <div className="flex h-full flex-col overflow-hidden rounded-xl border border-ui-border bg-ui-surface transition-colors hover:bg-ui-surface-hover">
        <div
          className={`h-1 w-full bg-linear-to-r ${color} ${enabled ? "" : "opacity-30"}`}
        />

        <div
          className="flex cursor-grab touch-none items-center gap-1.5 px-2.5 py-1.5 select-none active:cursor-grabbing"
          onPointerDown={(e) => {
            // Buttons inside the drag handle keep their own pointer behavior.
            if ((e.target as HTMLElement).closest("button")) return;
            dragControls.start(e);
          }}
        >
          <GripVertical size={12} className="shrink-0" />
          <EffectIcon
            type={type}
            className={enabled ? "" : "opacity-50 grayscale"}
          />
          <span className="flex-1 truncate text-[13px] font-semibold">
            {type}
          </span>

          <motion.button
            type="button"
            onClick={() => onChange({ ...effect, enabled: !enabled })}
            className={`shrink-0 rounded-md p-1 ${
              enabled ? "bg-[#4ade80]/12 text-[#4ade80]" : "bg-ui-surface"
            }`}
            whileHover={{ scale: 1.15 }}
            whileTap={{ scale: 0.9 }}
            title={enabled ? "Bypass" : "Enable"}
            aria-label={`${enabled ? "Bypass" : "Enable"} ${type}`}
            aria-pressed={enabled}
          >
            <Power size={12} />
          </motion.button>
          <motion.button
            type="button"
            onClick={onRemove}
            className="shrink-0 rounded-md bg-[#f87171]/10 p-1 text-[#f87171] transition-colors hover:bg-[#f87171]/22"
            whileHover={{ scale: 1.15 }}
            whileTap={{ scale: 0.85 }}
            aria-label={`Remove ${type}`}
          >
            <Trash2 size={12} />
          </motion.button>
        </div>

        <div
          inert={!enabled}
          className={`flex flex-1 flex-col px-2.5 pb-2.5 transition-opacity duration-200 ${
            enabled ? "" : "opacity-30"
          }`}
        >
          <div className="flex flex-col gap-1.5 border-t border-ui-border pt-2">
            {modes.length > 0 && (
              <select
                aria-label={`${type} mode`}
                value={mode}
                onChange={(e) => setParam("mode", e.target.value)}
                className="h-8 w-full py-0 text-sm pointer-fine:h-6 pointer-fine:text-xs"
              >
                {modes.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            )}

            {sliders.map((spec) => (
              <ParamSlider
                key={spec.field}
                id={`${id}-${spec.field}`}
                spec={spec}
                value={(values as Record<string, number>)[spec.field]!}
                onChange={(value) => setParam(spec.field, value)}
              />
            ))}
          </div>
        </div>
      </div>
    </Reorder.Item>
  );
}
