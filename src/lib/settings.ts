import {
  EFFECT_PRESETS,
  createEffectId,
  createEffectNode,
  type EffectNode,
  type EffectType,
} from "./effects";
import { EFFECT_BUILDERS } from "./audio/effectSpecs";
import {
  DEFAULT_OCTAVE_RANGE,
  DEFAULT_THEME_COLOR,
  OCTAVE_RANGES,
  SOUND_OPTIONS,
  type OctaveRange,
  type SoundType,
} from "./config";
import { PIANO_SCALE } from "./fitScale";
import { PITCH_CLASSES, isScaleId, type ScaleId } from "./theory";

// Bump only for incompatible storage changes.
export const SETTINGS_STORAGE_KEY = "solfege-piano.settings.v1";

// Limit the graph a corrupted or hand-edited entry can create.
const MAX_STORED_EFFECTS = 24;

export interface PianoSettings extends OctaveRange {
  volume: number;
  bgColor: string;
  soundType: SoundType;
  /** `null` follows the responsive fit. */
  pianoScale: number | null;
  labelsEnabled: boolean;
  solfegeEnabled: boolean;
  noteNamesEnabled: boolean;
  /** The note readout and Sustain button above the keys. */
  displayEnabled: boolean;
  /** Pitch class of Do, from 0 (C) to 11 (B). */
  tonic: number;
  scale: ScaleId;
  effectChain: EffectNode[];
}

// Reset preserves the effect chain.
export const DEFAULT_PREFERENCES: Omit<PianoSettings, "effectChain"> = {
  volume: 0.75,
  bgColor: DEFAULT_THEME_COLOR,
  soundType: "Piano",
  ...DEFAULT_OCTAVE_RANGE,
  pianoScale: null,
  labelsEnabled: true,
  solfegeEnabled: true,
  noteNamesEnabled: false,
  displayEnabled: true,
  tonic: 0,
  scale: "major",
};

export function createDefaultSettings(): PianoSettings {
  return { ...DEFAULT_PREFERENCES, effectChain: [createEffectNode("Reverb")] };
}

const HEX_COLOR = /^#[0-9a-f]{6}$/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readNumber<T>(
  value: unknown,
  min: number,
  max: number,
  fallback: T,
): number | T {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.min(Math.max(value, min), max)
    : fallback;
}

function readBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function parseEffectNode(value: unknown): EffectNode | null {
  if (!isRecord(value)) return null;

  const { type } = value;
  if (typeof type !== "string" || !Object.hasOwn(EFFECT_PRESETS, type)) {
    return null;
  }
  const effectType = type as EffectType;

  // Start from the preset so older entries gain newly added parameters.
  const params: Record<string, unknown> = { ...EFFECT_PRESETS[effectType] };
  const stored = isRecord(value.params) ? value.params : {};

  for (const key of Object.keys(params)) {
    const storedValue = stored[key];
    const isValid =
      key === "mode"
        ? typeof storedValue === "string" &&
          Object.hasOwn(EFFECT_BUILDERS[effectType], storedValue)
        : Number.isFinite(storedValue);
    if (isValid) params[key] = storedValue;
  }

  return {
    id: createEffectId(),
    type: effectType,
    enabled: readBoolean(value.enabled, true),
    params,
    // The loop preserves the preset's complete parameter shape.
  } as unknown as EffectNode;
}

export function parseSettings(value: unknown): PianoSettings {
  const defaults = createDefaultSettings();
  if (!isRecord(value)) return defaults;

  return {
    volume: readNumber(value.volume, 0, 1, defaults.volume),
    bgColor:
      typeof value.bgColor === "string" && HEX_COLOR.test(value.bgColor)
        ? value.bgColor
        : defaults.bgColor,
    soundType:
      SOUND_OPTIONS.find((option) => option === value.soundType) ??
      defaults.soundType,
    ...(OCTAVE_RANGES.find(
      ({ startOctave, endOctave }) =>
        startOctave === value.startOctave && endOctave === value.endOctave,
    ) ?? DEFAULT_OCTAVE_RANGE),
    pianoScale: readNumber(
      value.pianoScale,
      PIANO_SCALE.MIN,
      PIANO_SCALE.MAX,
      null,
    ),
    labelsEnabled: readBoolean(value.labelsEnabled, defaults.labelsEnabled),
    solfegeEnabled: readBoolean(value.solfegeEnabled, defaults.solfegeEnabled),
    noteNamesEnabled: readBoolean(
      value.noteNamesEnabled,
      defaults.noteNamesEnabled,
    ),
    displayEnabled: readBoolean(value.displayEnabled, defaults.displayEnabled),
    tonic:
      PITCH_CLASSES.find((pitchClass) => pitchClass === value.tonic) ??
      defaults.tonic,
    scale: isScaleId(value.scale) ? value.scale : defaults.scale,
    // An empty chain is intentional; only a missing chain uses the default.
    effectChain: Array.isArray(value.effectChain)
      ? value.effectChain
          .slice(0, MAX_STORED_EFFECTS)
          .map(parseEffectNode)
          .filter((node) => node !== null)
      : defaults.effectChain,
  };
}

export function loadSettings(): PianoSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    return parseSettings(raw === null ? null : JSON.parse(raw));
  } catch {
    return createDefaultSettings();
  }
}

export function saveSettings(settings: PianoSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Storage failures should not interrupt playback.
  }
}
