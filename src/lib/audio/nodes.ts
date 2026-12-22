/**
 * Native effects avoid asynchronous rebuilds and AudioWorklet blob URLs,
 * which conflict with live controls and the app's CSP.
 */
import type * as ToneType from "tone";
import type {
  CompressorParams,
  DistortionParams,
  ReverbParams,
} from "@/lib/effects";

export interface EffectBuildContext {
  Tone: typeof ToneType;
  nativeContext: AudioContext;
}

const MAX_DELAY_S = 1;

/** Mixes an effect with its dry signal. Subclasses wire the wet path. */
abstract class WetDryEffect {
  readonly input: ToneType.Gain;
  readonly output: ToneType.Gain;
  protected readonly wetGain: GainNode;
  private readonly dryGain: GainNode;

  constructor({ Tone, nativeContext }: EffectBuildContext) {
    this.input = new Tone.Gain();
    this.output = new Tone.Gain();
    this.wetGain = nativeContext.createGain();
    this.dryGain = nativeContext.createGain();
    Tone.connect(this.input, this.dryGain);
    Tone.connect(this.dryGain, this.output);
  }

  protected setMix(mix: number) {
    this.wetGain.gain.value = mix;
    this.dryGain.gain.value = 1 - mix;
  }

  dispose() {
    this.input.dispose();
    this.output.dispose();
    this.wetGain.disconnect();
    this.dryGain.disconnect();
  }
}

const IMPULSE_DECAY_EXPONENT = 3;

// Coalesce expensive impulse rebuilds while dragging the decay slider.
const IMPULSE_REBUILD_DEBOUNCE_MS = 120;

function createImpulseResponse(context: AudioContext, duration: number) {
  const { sampleRate } = context;
  const length = Math.max(1, Math.floor(sampleRate * duration));
  const impulse = context.createBuffer(2, length, sampleRate);
  const left = impulse.getChannelData(0);
  const right = impulse.getChannelData(1);
  for (let i = 0; i < length; i++) {
    const fade = Math.pow(1 - i / length, IMPULSE_DECAY_EXPONENT);
    left[i] = (Math.random() * 2 - 1) * fade;
    right[i] = (Math.random() * 2 - 1) * fade;
  }
  return impulse;
}

export class NativeReverb extends WetDryEffect {
  private readonly nativeContext: AudioContext;
  private readonly preDelay: DelayNode;
  private readonly convolver: ConvolverNode;
  private decay: number;
  private impulseTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(context: EffectBuildContext, params: ReverbParams) {
    super(context);
    const { Tone, nativeContext } = context;
    this.nativeContext = nativeContext;
    this.decay = params.decay;

    this.preDelay = nativeContext.createDelay(MAX_DELAY_S);
    this.convolver = nativeContext.createConvolver();
    this.convolver.buffer = createImpulseResponse(nativeContext, params.decay);

    Tone.connect(this.input, this.preDelay);
    this.preDelay.connect(this.convolver);
    this.convolver.connect(this.wetGain);
    Tone.connect(this.wetGain, this.output);
    this.update(params);
  }

  update({ mix, preDelay, decay }: ReverbParams) {
    this.setMix(mix);
    this.preDelay.delayTime.value = preDelay;
    if (decay === this.decay) return;

    this.decay = decay;
    clearTimeout(this.impulseTimer);
    this.impulseTimer = setTimeout(() => {
      this.convolver.buffer = createImpulseResponse(this.nativeContext, decay);
    }, IMPULSE_REBUILD_DEBOUNCE_MS);
  }

  dispose() {
    clearTimeout(this.impulseTimer);
    super.dispose();
    this.preDelay.disconnect();
    this.convolver.disconnect();
  }
}

const CRUSHER_CURVE_SIZE = 1024;

function createCrusherCurve(amount: number) {
  const bits = Math.max(1, Math.round((1 - amount) * 8));
  const steps = Math.pow(2, bits);
  const curve = new Float32Array(CRUSHER_CURVE_SIZE);
  for (let i = 0; i < CRUSHER_CURVE_SIZE; i++) {
    const x = (i * 2) / CRUSHER_CURVE_SIZE - 1;
    curve[i] = Math.round(x * steps) / steps;
  }
  return curve;
}

export class NativeBitCrusher extends WetDryEffect {
  private readonly waveShaper: WaveShaperNode;

  constructor(context: EffectBuildContext, params: DistortionParams) {
    super(context);
    const { Tone, nativeContext } = context;
    this.waveShaper = nativeContext.createWaveShaper();

    Tone.connect(this.input, this.waveShaper);
    this.waveShaper.connect(this.wetGain);
    Tone.connect(this.wetGain, this.output);
    this.update(params);
  }

  update({ mix, amount }: DistortionParams) {
    this.setMix(mix);
    this.waveShaper.curve = createCrusherCurve(amount);
  }

  dispose() {
    super.dispose();
    this.waveShaper.disconnect();
  }
}

const COMPRESSOR_ATTACK_S = 0.003;
const COMPRESSOR_RELEASE_S = 0.25;

/** Tone's Compressor has no wet control, so this gives it a dry path. */
export class ParallelCompressor extends WetDryEffect {
  private readonly compressor: ToneType.Compressor;

  constructor(context: EffectBuildContext, params: CompressorParams) {
    super(context);
    const { Tone } = context;
    this.compressor = new Tone.Compressor({
      threshold: params.threshold,
      ratio: params.ratio,
      attack: COMPRESSOR_ATTACK_S,
      release: COMPRESSOR_RELEASE_S,
    });

    Tone.connect(this.input, this.compressor);
    Tone.connect(this.compressor, this.wetGain);
    Tone.connect(this.wetGain, this.output);
    this.update(params);
  }

  update({ mix, threshold, ratio }: CompressorParams) {
    this.setMix(mix);
    this.compressor.threshold.value = threshold;
    this.compressor.ratio.value = ratio;
  }

  dispose() {
    super.dispose();
    this.compressor.dispose();
  }
}

/**
 * Freeverb delay tunings are fixed to their 44.1 kHz reference values.
 * Rescaling them would detune the mutually prime delay network.
 */
const FREEVERB_REFERENCE_SAMPLE_RATE = 44100;
const FREEVERB_COMB_TUNINGS_IN_SAMPLES = [
  1557, 1617, 1491, 1422, 1277, 1356, 1188, 1116,
];
const FREEVERB_ALLPASS_FREQUENCIES = [225, 556, 441, 341];
const FREEVERB_ALLPASS_GAIN = 0.5;
const FREEVERB_DAMPENING_HZ = 3000;

// Maximally flat Butterworth response: -10·log₁₀(2).
const BUTTERWORTH_Q = -3.0102999566398125;

/** A delay whose output feeds back through a lowpass filter. */
function createCombFilter(context: AudioContext, delayTime: number) {
  const delay = context.createDelay(MAX_DELAY_S);
  delay.delayTime.value = delayTime;

  const lowpass = context.createBiquadFilter();
  lowpass.type = "lowpass";
  lowpass.frequency.value = FREEVERB_DAMPENING_HZ;
  lowpass.Q.value = BUTTERWORTH_Q;

  const feedback = context.createGain();

  delay.connect(lowpass);
  lowpass.connect(feedback);
  feedback.connect(delay);
  return { delay, lowpass, feedback };
}

function createAllpassFilter(context: AudioContext, delayTime: number) {
  const input = context.createGain();
  const output = context.createGain();

  const delay = context.createDelay(MAX_DELAY_S);
  delay.delayTime.value = delayTime;

  const feedback = context.createGain();
  feedback.gain.value = FREEVERB_ALLPASS_GAIN;

  const feedforward = context.createGain();
  feedforward.gain.value = -FREEVERB_ALLPASS_GAIN;

  input.connect(delay);
  input.connect(feedforward);
  feedforward.connect(output);
  delay.connect(output);
  delay.connect(feedback);
  feedback.connect(delay);
  return { input, output, delay, feedback, feedforward };
}

export class NativeFreeverb extends WetDryEffect {
  private readonly preDelay: DelayNode;
  private readonly combs: ReturnType<typeof createCombFilter>[];
  private readonly allpasses: ReturnType<typeof createAllpassFilter>[];

  constructor(context: EffectBuildContext, params: ReverbParams) {
    super(context);
    const { Tone, nativeContext } = context;
    this.preDelay = nativeContext.createDelay(MAX_DELAY_S);
    this.combs = FREEVERB_COMB_TUNINGS_IN_SAMPLES.map((samples) =>
      createCombFilter(nativeContext, samples / FREEVERB_REFERENCE_SAMPLE_RATE),
    );
    this.allpasses = FREEVERB_ALLPASS_FREQUENCIES.map((frequency) =>
      createAllpassFilter(nativeContext, 1 / frequency),
    );

    Tone.connect(this.input, this.preDelay);
    this.preDelay.connect(this.wetGain);

    // The combs run in parallel, then the allpass filters in series.
    this.combs.forEach(({ delay }) => {
      this.wetGain.connect(delay);
      delay.connect(this.allpasses[0]!.input);
    });
    this.allpasses.forEach(({ output }, index) => {
      Tone.connect(output, this.allpasses[index + 1]?.input ?? this.output);
    });
    this.update(params);
  }

  update({ mix, preDelay, roomSize }: ReverbParams) {
    this.setMix(mix);
    this.preDelay.delayTime.value = preDelay;
    this.combs.forEach(({ feedback }) => {
      // Stay below unity so the feedback decays.
      feedback.gain.value = roomSize * 0.28 + 0.7;
    });
  }

  dispose() {
    super.dispose();
    this.preDelay.disconnect();
    [...this.combs, ...this.allpasses].forEach((filter) => {
      Object.values(filter).forEach((node) => node.disconnect());
    });
  }
}
