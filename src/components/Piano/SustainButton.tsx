interface SustainButtonProps {
  isActive: boolean;
  onToggle: () => void;
}

export function SustainButton({ isActive, onToggle }: SustainButtonProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={isActive}
      className="sustain-button"
      title="Sustain (Space)"
    >
      <span className="sustain-led" aria-hidden="true" />
      <span className="flex flex-col items-start leading-tight">
        <span className="text-[13px] font-semibold">Sustain</span>
        <span className="text-[10px] font-medium text-white/45">
          {isActive ? "On" : "Off"}
          <span className="max-sm:hidden"> · Space</span>
        </span>
      </span>
    </button>
  );
}
