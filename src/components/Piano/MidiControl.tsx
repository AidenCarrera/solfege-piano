import { Cable } from "lucide-react";
import type { MidiInput } from "./hooks/useMidiInput";

export function MidiControl({ midi }: { midi: MidiInput }) {
  const { supported, status, devices, connect } = midi;

  if (!supported) {
    return (
      <p className="flex h-8 items-center text-[13px] text-ui-subtle">
        Not available in this browser
      </p>
    );
  }

  if (status === "connected") {
    const hasDevice = devices.length > 0;
    return (
      <p className="flex h-8 min-w-0 items-center gap-2 text-[13px]">
        <span
          className={`size-2 shrink-0 rounded-full ${
            hasDevice ? "bg-green-500" : "bg-amber-400"
          }`}
        />
        <span className="truncate">
          {hasDevice ? devices.join(", ") : "Waiting for a device…"}
        </span>
      </p>
    );
  }

  const isDenied = status === "denied";
  const isConnecting = status === "connecting";
  return (
    <div className="flex h-8 items-center gap-2">
      <button
        type="button"
        onClick={connect}
        disabled={isConnecting}
        className="flex h-8 items-center gap-1.5 rounded-lg border border-ui-border bg-ui-surface px-3 text-[13px] font-medium transition-colors hover:bg-ui-surface-hover disabled:opacity-60"
      >
        <Cable size={14} aria-hidden="true" />
        {isConnecting ? "Connecting…" : isDenied ? "Try again" : "Connect"}
      </button>
      {isDenied && (
        <span className="text-[11px] leading-snug text-danger">
          Access was blocked
        </span>
      )}
    </div>
  );
}
