import type { SoundType } from "@/lib/config";
import type { EffectNode } from "@/lib/effects";
import type { Note } from "@/lib/note";
import { useEffectChain } from "./useEffectChain";
import { useSampler } from "./useSampler";
import { useToneEngine } from "./useToneEngine";

interface NotePlayerOptions {
  /** Must keep its identity between renders, or the samples reload. */
  notes: readonly Note[];
  soundType: SoundType;
  volume: number;
  effectChain: EffectNode[];
}

export interface PlayerStatus {
  isReady: boolean;
  isLoading: boolean;
  /** From 0 to 1. */
  progress: number;
  error: string | null;
  retry: () => void;
}

export function useNotePlayer({
  notes,
  soundType,
  volume,
  effectChain,
}: NotePlayerOptions) {
  const toneEngine = useToneEngine();
  const { engine } = toneEngine;
  const samples = useSampler(engine?.Tone ?? null, soundType, notes, volume);
  useEffectChain(engine, samples.sampler, effectChain, toneEngine.contextState);

  let error: string | null = null;
  if (toneEngine.hasFailed) error = "The audio engine could not be loaded.";
  if (samples.hasFailed) error = "The audio samples could not be loaded.";

  const isReady = samples.sampler !== null;
  const status: PlayerStatus = {
    isReady,
    isLoading: toneEngine.isStarted && !isReady && error === null,
    progress: samples.progress,
    error,
    retry: engine ? samples.retry : toneEngine.retry,
  };

  return {
    status,
    playNote: samples.playNote,
    releaseNotes: samples.releaseNotes,
    stopAllNotes: samples.stopAllNotes,
  };
}
