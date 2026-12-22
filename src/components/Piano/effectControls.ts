import type { EffectMode, EffectParamField, EffectType } from "@/lib/effects";

interface ModeOption {
  value: string;
  label: string;
}

export const EFFECT_MODES: Record<EffectType, readonly ModeOption[]> = {
  Reverb: [
    { value: "Native", label: "Convolver" },
    { value: "Chamber", label: "Chamber" },
  ],
  Delay: [
    { value: "Feedback", label: "Feedback" },
    { value: "PingPong", label: "Ping-Pong" },
  ],
  Modulation: [
    { value: "Chorus", label: "Chorus" },
    { value: "Vibrato", label: "Vibrato" },
    { value: "Phaser", label: "Phaser" },
  ],
  Distortion: [
    { value: "Distortion", label: "Overdrive" },
    { value: "BitCrusher", label: "BitCrusher" },
    { value: "Chebyshev", label: "Wavefolder" },
  ],
  Filter: [
    { value: "AutoWah", label: "AutoWah" },
    { value: "AutoFilter", label: "AutoFilter" },
  ],
  Compressor: [],
} satisfies {
  [T in EffectType]: readonly (ModeOption & { value: EffectMode<T> })[];
};

export interface ParamSliderSpec {
  field: string;
  label: string;
  min: number;
  max: number;
  step: number;
  format: (value: number) => string;
  /** The modes that use this parameter. Omit it when they all do. */
  modes?: readonly string[];
}

const percent = (value: number) => `${Math.round(value * 100)}%`;
const milliseconds = (value: number) => `${Math.round(value * 1000)}ms`;

const MIX = {
  field: "mix",
  label: "Mix",
  min: 0,
  max: 1,
  step: 0.01,
  format: percent,
} as const;

export const EFFECT_PARAM_SLIDERS: Record<
  EffectType,
  readonly ParamSliderSpec[]
> = {
  Reverb: [
    MIX,
    {
      field: "decay",
      label: "Decay",
      min: 0.5,
      max: 10,
      step: 0.1,
      format: (value) => `${value.toFixed(1)}s`,
      modes: ["Native"],
    },
    {
      field: "preDelay",
      label: "Pre-Delay",
      min: 0,
      max: 0.15,
      step: 0.005,
      format: milliseconds,
    },
    {
      field: "roomSize",
      label: "Room Size",
      min: 0,
      max: 1,
      step: 0.01,
      format: percent,
      modes: ["Chamber"],
    },
  ],
  Delay: [
    MIX,
    {
      field: "delayTime",
      label: "Time",
      min: 0.01,
      max: 1,
      step: 0.01,
      format: milliseconds,
    },
    {
      field: "feedback",
      label: "Feedback",
      min: 0,
      max: 0.9,
      step: 0.01,
      format: percent,
    },
  ],
  Modulation: [
    MIX,
    {
      field: "frequency",
      label: "Rate",
      min: 0.1,
      max: 10,
      step: 0.1,
      format: (value) => `${value.toFixed(1)}Hz`,
    },
    {
      field: "depth",
      label: "Depth",
      min: 0,
      max: 1,
      step: 0.01,
      format: percent,
      modes: ["Chorus", "Vibrato"],
    },
  ],
  Distortion: [
    MIX,
    {
      field: "amount",
      label: "Amount",
      min: 0,
      max: 1,
      step: 0.01,
      format: percent,
    },
  ],
  Compressor: [
    MIX,
    {
      field: "threshold",
      label: "Threshold",
      min: -60,
      max: 0,
      step: 1,
      format: (value) => `${value}dB`,
    },
    {
      field: "ratio",
      label: "Ratio",
      min: 1,
      max: 20,
      step: 0.5,
      format: (value) => `${value}:1`,
    },
  ],
  Filter: [
    MIX,
    {
      field: "baseFrequency",
      label: "Base Freq",
      min: 50,
      max: 2000,
      step: 10,
      format: (value) => `${value}Hz`,
    },
    {
      field: "octaves",
      label: "Octaves",
      min: 1,
      max: 8,
      step: 0.5,
      format: (value) => `${value}`,
    },
  ],
} satisfies {
  [T in EffectType]: readonly (ParamSliderSpec & {
    field: EffectParamField<T>;
    modes?: readonly EffectMode<T>[];
  })[];
};
