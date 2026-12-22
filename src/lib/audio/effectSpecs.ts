import type * as ToneType from "tone";
import type {
  DelayParams,
  DistortionParams,
  EffectMode,
  EffectParamsByType,
  EffectType,
  FilterParams,
  ModulationParams,
} from "@/lib/effects";
import {
  NativeBitCrusher,
  NativeFreeverb,
  NativeReverb,
  ParallelCompressor,
  type EffectBuildContext,
} from "./nodes";

export interface EffectAdapter<T extends EffectType = EffectType> {
  readonly input: ToneType.InputNode;
  readonly output: ToneType.OutputNode;
  update(params: EffectParamsByType[T]): void;
  dispose(): void;
}

export interface EffectBuilder<T extends EffectType> {
  /** LFO effects require an unlocked audio context. */
  requiresRunningContext?: boolean;
  create(
    context: EffectBuildContext,
    params: EffectParamsByType[T],
  ): EffectAdapter<T>;
}

function toneAdapter<T extends EffectType, N extends ToneType.ToneAudioNode>(
  node: N,
  applyParams: (node: N, params: EffectParamsByType[T]) => void,
  params: EffectParamsByType[T],
): EffectAdapter<T> {
  applyParams(node, params);
  return {
    input: node,
    output: node,
    update: (next) => applyParams(node, next),
    dispose: () => node.dispose(),
  };
}

const reverbBuilders: Record<EffectMode<"Reverb">, EffectBuilder<"Reverb">> = {
  Native: { create: (context, params) => new NativeReverb(context, params) },
  Chamber: { create: (context, params) => new NativeFreeverb(context, params) },
};

function applyDelayParams(
  node: ToneType.FeedbackDelay | ToneType.PingPongDelay,
  params: DelayParams,
) {
  node.wet.value = params.mix;
  node.delayTime.value = params.delayTime;
  node.feedback.value = params.feedback;
}

const delayBuilders: Record<EffectMode<"Delay">, EffectBuilder<"Delay">> = {
  Feedback: {
    create: ({ Tone }, params) =>
      toneAdapter(
        new Tone.FeedbackDelay({
          delayTime: params.delayTime,
          feedback: params.feedback,
        }),
        applyDelayParams,
        params,
      ),
  },
  PingPong: {
    create: ({ Tone }, params) =>
      toneAdapter(
        new Tone.PingPongDelay({
          delayTime: params.delayTime,
          feedback: params.feedback,
        }),
        applyDelayParams,
        params,
      ),
  },
};

const CHORUS_DELAY_TIME_MS = 2.5;

const PHASER_SETTINGS = {
  octaves: 2,
  baseFrequency: 350,
  stages: 6,
  Q: 2,
} as const;

const modulationBuilders: Record<
  EffectMode<"Modulation">,
  EffectBuilder<"Modulation">
> = {
  Chorus: {
    requiresRunningContext: true,
    create: ({ Tone }, params) =>
      toneAdapter(
        new Tone.Chorus({
          frequency: params.frequency,
          delayTime: CHORUS_DELAY_TIME_MS,
          depth: params.depth,
        }).start(),
        (node, next: ModulationParams) => {
          node.wet.value = next.mix;
          node.frequency.value = next.frequency;
          node.depth = next.depth;
        },
        params,
      ),
  },
  Vibrato: {
    requiresRunningContext: true,
    create: ({ Tone }, params) =>
      toneAdapter(
        new Tone.Vibrato({
          frequency: params.frequency,
          depth: params.depth,
        }),
        (node, next: ModulationParams) => {
          node.wet.value = next.mix;
          node.frequency.value = next.frequency;
          node.depth.value = next.depth;
        },
        params,
      ),
  },
  Phaser: {
    requiresRunningContext: true,
    create: ({ Tone }, params) =>
      toneAdapter(
        new Tone.Phaser({
          frequency: params.frequency,
          ...PHASER_SETTINGS,
          wet: params.mix,
        }),
        // Phaser has no depth control.
        (node, next: ModulationParams) => {
          node.wet.value = next.mix;
          node.frequency.value = next.frequency;
        },
        params,
      ),
  },
};

function amountToChebyshevOrder(amount: number): number {
  return Math.max(1, Math.round(amount * 50));
}

const distortionBuilders: Record<
  EffectMode<"Distortion">,
  EffectBuilder<"Distortion">
> = {
  Distortion: {
    create: ({ Tone }, params) =>
      toneAdapter(
        new Tone.Distortion({ distortion: params.amount }),
        (node, next: DistortionParams) => {
          node.wet.value = next.mix;
          node.distortion = next.amount;
        },
        params,
      ),
  },
  BitCrusher: {
    create: (context, params) => new NativeBitCrusher(context, params),
  },
  Chebyshev: {
    create: ({ Tone }, params) =>
      toneAdapter(
        new Tone.Chebyshev({ order: amountToChebyshevOrder(params.amount) }),
        (node, next: DistortionParams) => {
          node.wet.value = next.mix;
          node.order = amountToChebyshevOrder(next.amount);
        },
        params,
      ),
  },
};

const AUTO_FILTER_FREQUENCY_HZ = 2;

const filterBuilders: Record<EffectMode<"Filter">, EffectBuilder<"Filter">> = {
  AutoWah: {
    create: ({ Tone }, params) =>
      toneAdapter(
        new Tone.AutoWah({
          baseFrequency: params.baseFrequency,
          octaves: params.octaves,
          sensitivity: params.sensitivity,
        }),
        (node, next: FilterParams) => {
          node.wet.value = next.mix;
          node.baseFrequency = next.baseFrequency;
          node.octaves = next.octaves;
          node.sensitivity = next.sensitivity;
        },
        params,
      ),
  },
  AutoFilter: {
    requiresRunningContext: true,
    create: ({ Tone }, params) =>
      toneAdapter(
        new Tone.AutoFilter({
          frequency: AUTO_FILTER_FREQUENCY_HZ,
          baseFrequency: params.baseFrequency,
          octaves: params.octaves,
        }).start(),
        // AutoFilter has no envelope sensitivity control.
        (node, next: FilterParams) => {
          node.wet.value = next.mix;
          node.baseFrequency = next.baseFrequency;
          node.octaves = next.octaves;
        },
        params,
      ),
  },
};

const compressorBuilders: Record<
  EffectMode<"Compressor">,
  EffectBuilder<"Compressor">
> = {
  Compressor: {
    create: (context, params) => new ParallelCompressor(context, params),
  },
};

// A mode change selects a different node topology.
export const EFFECT_BUILDERS: {
  [T in EffectType]: Record<EffectMode<T>, EffectBuilder<T>>;
} = {
  Reverb: reverbBuilders,
  Delay: delayBuilders,
  Modulation: modulationBuilders,
  Distortion: distortionBuilders,
  Filter: filterBuilders,
  Compressor: compressorBuilders,
};
