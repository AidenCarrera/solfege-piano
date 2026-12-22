import type { EffectType } from "@/lib/effects";
import { EFFECT_META } from "./effectMeta";

export function EffectIcon({
  type,
  className = "",
}: {
  type: EffectType;
  className?: string;
}) {
  const { Icon, color } = EFFECT_META[type];
  return (
    <span
      className={`flex size-5 shrink-0 items-center justify-center rounded-md bg-linear-to-br text-white ${color} ${className}`}
    >
      <Icon size={14} />
    </span>
  );
}
