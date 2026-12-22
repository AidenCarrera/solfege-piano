import { Pipette } from "lucide-react";
import { BACKGROUND_SWATCHES } from "@/lib/config";

const SWATCH =
  "size-7 rounded-full border border-ui-border transition-transform hover:scale-110";
const SELECTED = "ring-2 ring-accent ring-offset-2 ring-offset-(--background)";
const RAINBOW =
  "conic-gradient(from 0deg, oklch(0.75 0.15 25), oklch(0.8 0.15 95), oklch(0.75 0.15 145), oklch(0.72 0.14 200), oklch(0.65 0.17 265), oklch(0.7 0.16 320), oklch(0.75 0.15 25))";

interface BackgroundPickerProps {
  color: string;
  onChange: (color: string) => void;
}

export function BackgroundPicker({ color, onChange }: BackgroundPickerProps) {
  const preset = BACKGROUND_SWATCHES.find((swatch) => swatch.color === color);

  return (
    <div className="flex flex-wrap items-center gap-2">
      {BACKGROUND_SWATCHES.map((swatch) => (
        <button
          key={swatch.color}
          type="button"
          aria-label={swatch.name}
          aria-pressed={swatch === preset}
          title={swatch.name}
          onClick={() => onChange(swatch.color)}
          className={`${SWATCH} ${swatch === preset ? SELECTED : ""}`}
          style={{ background: swatch.color }}
        />
      ))}
      <label
        title="Custom color"
        className={`relative flex cursor-pointer items-center justify-center ${SWATCH} ${
          preset ? "" : SELECTED
        }`}
        style={{ background: preset ? RAINBOW : color }}
      >
        <Pipette
          size={13}
          className="text-white drop-shadow-[0_1px_1px_rgb(0_0_0/0.6)]"
          aria-hidden="true"
        />
        <input
          type="color"
          aria-label="Custom background color"
          value={color}
          onChange={(e) => onChange(e.target.value)}
          className="absolute inset-0 size-full cursor-pointer opacity-0"
        />
      </label>
    </div>
  );
}
