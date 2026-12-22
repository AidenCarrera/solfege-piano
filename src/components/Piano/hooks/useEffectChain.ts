import { useEffect, useRef } from "react";
import type * as ToneType from "tone";
import type { EffectNode, EffectNodeOf, EffectType } from "@/lib/effects";
import {
  EFFECT_BUILDERS,
  type EffectAdapter,
  type EffectBuilder,
} from "@/lib/audio/effectSpecs";
import type { EffectBuildContext } from "@/lib/audio/nodes";
import type { ToneEngine } from "./useToneEngine";

interface ActiveEffect {
  mode: string;
  adapter: EffectAdapter;
}

function reconcileNode<T extends EffectType>(
  node: EffectNodeOf<T>,
  existing: ActiveEffect | undefined,
  context: EffectBuildContext,
): ActiveEffect | null {
  if (existing && existing.mode === node.params.mode) {
    existing.adapter.update(node.params);
    return existing;
  }
  existing?.adapter.dispose();

  // TypeScript cannot infer the correlation between effect type and mode.
  const builders = EFFECT_BUILDERS[node.type] as Record<
    string,
    EffectBuilder<T> | undefined
  >;
  const builder = builders[node.params.mode];
  if (!builder) return null;

  const isRunning = context.Tone.getContext().state === "running";
  if (builder.requiresRunningContext && !isRunning) return null;

  return {
    mode: node.params.mode,
    adapter: builder.create(context, node.params),
  };
}

/** Routes the source through the enabled effects and on to the engine output. */
export function useEffectChain(
  engine: ToneEngine | null,
  source: ToneType.ToneAudioNode | null,
  effectChain: EffectNode[],
  // Effects that need a running context are built once this changes.
  contextState: AudioContextState,
) {
  const activeEffectsRef = useRef<Map<string, ActiveEffect>>(new Map());

  useEffect(() => {
    if (!engine || !source) return;
    const { Tone, output } = engine;
    const nativeContext = Tone.getContext().rawContext as AudioContext;

    const nextActive = new Map<string, ActiveEffect>();
    effectChain.forEach((node) => {
      const existing = activeEffectsRef.current.get(node.id);
      const effect = reconcileNode(node, existing, { Tone, nativeContext });
      if (effect) nextActive.set(node.id, effect);
    });

    activeEffectsRef.current.forEach((effect, id) => {
      if (!nextActive.has(id)) effect.adapter.dispose();
    });
    activeEffectsRef.current = nextActive;

    source.disconnect();
    nextActive.forEach(({ adapter }) => adapter.output.disconnect());

    let currentOutput: ToneType.OutputNode = source;
    effectChain.forEach((node) => {
      const effect = node.enabled ? nextActive.get(node.id) : undefined;
      if (!effect) return;
      Tone.connect(currentOutput, effect.adapter.input);
      currentOutput = effect.adapter.output;
    });
    Tone.connect(currentOutput, output);
  }, [engine, source, effectChain, contextState]);

  useEffect(
    () => () => {
      activeEffectsRef.current.forEach((effect) => effect.adapter.dispose());
      activeEffectsRef.current = new Map();
    },
    [],
  );
}
