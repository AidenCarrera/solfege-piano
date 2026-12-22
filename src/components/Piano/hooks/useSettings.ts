import { useSyncExternalStore } from "react";
import {
  DEFAULT_PREFERENCES,
  createDefaultSettings,
  loadSettings,
  saveSettings,
  type PianoSettings,
} from "@/lib/settings";

const SAVE_DEBOUNCE_MS = 250;

// SSR uses defaults; the client store hydrates from localStorage.
const serverSnapshot = createDefaultSettings();
let snapshot: PianoSettings | null = null;
const listeners = new Set<() => void>();
let saveTimer: ReturnType<typeof setTimeout> | undefined;

function getSnapshot(): PianoSettings {
  // React requires repeated reads to return the same object until a change.
  snapshot ??= loadSettings();
  return snapshot;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function updateSettings(patch: Partial<PianoSettings>): void {
  const next = { ...getSnapshot(), ...patch };
  snapshot = next;
  listeners.forEach((listener) => listener());

  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => saveSettings(next), SAVE_DEBOUNCE_MS);
}

/** Restores every preference but keeps the effect chain. */
export function resetSettings(): void {
  updateSettings(DEFAULT_PREFERENCES);
}

export function useSettings(): PianoSettings {
  return useSyncExternalStore(subscribe, getSnapshot, () => serverSnapshot);
}
