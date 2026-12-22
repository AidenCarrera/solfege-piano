import { useCallback, useEffect, useState } from "react";
import type * as ToneType from "tone";

// Loading waits this long unless the visitor interacts first, so it does not
// compete with the first paint.
const PRELOAD_DELAY_MS = 1500;

// Reduce Tone's default scheduling delay for live input.
const LOOK_AHEAD_S = 0.01;

// Leave a small amount of output headroom.
const LIMITER_THRESHOLD_DB = -1;

export interface ToneEngine {
  Tone: typeof ToneType;
  /** Everything the piano plays ends up here. */
  output: ToneType.Limiter;
}

// Outside the hook because the React Compiler skips functions with import().
async function loadEngine(): Promise<ToneEngine> {
  const Tone = await import("tone");
  const context = Tone.getContext();
  context.lookAhead = LOOK_AHEAD_S;
  // Initialize scheduling before constructing LFO effects.
  Tone.getTransport();

  const output = new Tone.Limiter(LIMITER_THRESHOLD_DB);
  output.connect(context.rawContext.destination);
  return { Tone, output };
}

async function unlockAudio({ Tone }: ToneEngine) {
  if (Tone.getContext().state !== "running") await Tone.start();

  // Warm up the output device so its startup latency misses the first note.
  const context = Tone.getContext().rawContext;
  const source = context.createBufferSource();
  source.buffer = context.createBuffer(1, 1, context.sampleRate);
  source.connect(context.destination);
  source.start(0);
}

/** Browsers only start audio after a click, a tap, or a key press. */
function useHasInteracted(): boolean {
  const [hasInteracted, setHasInteracted] = useState(false);

  useEffect(() => {
    if (hasInteracted) return;

    const handleInteraction = () => setHasInteracted(true);
    const options = { capture: true, passive: true };
    window.addEventListener("pointerdown", handleInteraction, options);
    window.addEventListener("keydown", handleInteraction, options);
    return () => {
      window.removeEventListener("pointerdown", handleInteraction, options);
      window.removeEventListener("keydown", handleInteraction, options);
    };
  }, [hasInteracted]);

  return hasInteracted;
}

export function useToneEngine() {
  const [engine, setEngine] = useState<ToneEngine | null>(null);
  const [contextState, setContextState] =
    useState<AudioContextState>("suspended");
  const [attempt, setAttempt] = useState(0);
  const [failedAttempt, setFailedAttempt] = useState<number | null>(null);

  const hasInteracted = useHasInteracted();
  const [delayElapsed, setDelayElapsed] = useState(false);
  const isStarted = hasInteracted || delayElapsed;

  useEffect(() => {
    const timer = setTimeout(() => setDelayElapsed(true), PRELOAD_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!isStarted) return;
    let cancelled = false;
    let loaded: ToneEngine | undefined;

    loadEngine()
      .then((result) => {
        loaded = result;
        if (cancelled) result.output.dispose();
        else setEngine(result);
      })
      .catch(() => {
        if (!cancelled) setFailedAttempt(attempt);
      });

    return () => {
      cancelled = true;
      loaded?.output.dispose();
    };
  }, [isStarted, attempt]);

  useEffect(() => {
    if (!engine || !hasInteracted) return;
    // A refusal is harmless because playing a note asks again.
    unlockAudio(engine).catch(() => {});
  }, [engine, hasInteracted]);

  useEffect(() => {
    if (!engine) return;
    const context = engine.Tone.getContext().rawContext;

    const syncState = () => setContextState(context.state);
    context.addEventListener("statechange", syncState);
    syncState();
    return () => context.removeEventListener("statechange", syncState);
  }, [engine]);

  const retry = useCallback(() => setAttempt((previous) => previous + 1), []);

  return {
    engine,
    contextState,
    isStarted,
    hasFailed: failedAttempt === attempt,
    retry,
  };
}
