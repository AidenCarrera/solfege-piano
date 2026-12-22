import { useCallback, useEffect, useMemo, useState } from "react";
import type * as ToneType from "tone";
import type { SoundType } from "@/lib/config";
import type { Note } from "@/lib/note";

// Leave headroom for chords and boosting effects.
const HEADROOM_DB = 3;

const ENVELOPES = {
  Piano: { attack: 0.01, release: 0.8, curve: "exponential" },
  Solfege: { attack: 0.01, release: 0.55, curve: "linear" },
} as const satisfies Record<SoundType, object>;

// Sample filenames spell sharps with "s", but Tone expects "#".
function toToneName(noteName: string): string {
  return noteName.replace("s", "#");
}

function setVolume(
  Tone: typeof ToneType,
  sampler: ToneType.Sampler,
  volume: number,
) {
  sampler.volume.value = Tone.gainToDb(volume) - HEADROOM_DB;
}

interface SampleBank {
  loadedCount: number;
  sampler: ToneType.Sampler | null;
  hasFailed: boolean;
}

const EMPTY_BANK: SampleBank = {
  loadedCount: 0,
  sampler: null,
  hasFailed: false,
};

/** Downloads a voice's samples and plays them. */
export function useSampler(
  Tone: typeof ToneType | null,
  soundType: SoundType,
  notes: readonly Note[],
  volume: number,
) {
  const [attempt, setAttempt] = useState(0);
  // Results carry their request so an older one cannot replace the current bank.
  const request = useMemo(
    () => ({ soundType, notes, attempt }),
    [soundType, notes, attempt],
  );
  const [result, setResult] = useState({ request, bank: EMPTY_BANK });
  const bank = result.request === request ? result.bank : EMPTY_BANK;
  const { sampler } = bank;

  useEffect(() => {
    if (!Tone) return;
    let isActive = true;
    let newSampler: ToneType.Sampler | undefined;
    let loadedCount = 0;
    const directory = `/samples/${request.soundType.toLowerCase()}`;

    const report = (update: Partial<SampleBank>) => {
      if (!isActive) return;
      setResult({ request, bank: { ...EMPTY_BANK, loadedCount, ...update } });
    };

    const loadSample = async ({ name }: Note) => {
      const buffer = await Tone.ToneAudioBuffer.load(
        `${directory}/${name}.mp3`,
      );
      loadedCount += 1;
      report({});
      return [toToneName(name), buffer] as const;
    };

    Promise.all(request.notes.map(loadSample))
      .then((samples) => {
        if (!isActive) return;
        newSampler = new Tone.Sampler({
          urls: Object.fromEntries(samples),
          ...ENVELOPES[request.soundType],
        });
        report({ sampler: newSampler });
      })
      .catch(() => {
        report({ hasFailed: true });
        // Samples that still arrive must not hide the failure.
        isActive = false;
      });

    return () => {
      isActive = false;
      newSampler?.dispose();
    };
  }, [Tone, request]);

  // Changing the volume must not rebuild the sampler and cut off notes.
  useEffect(() => {
    if (Tone && sampler) setVolume(Tone, sampler, volume);
  }, [Tone, sampler, volume]);

  const playNote = useCallback(
    (noteName: string, velocity = 1) => {
      if (!Tone || !sampler) return;
      if (Tone.getContext().state !== "running") {
        // The note still sounds if the browser allows audio later.
        Tone.start().catch(() => {});
      }

      // Retrigger from silence instead of layering the same note.
      const toneName = toToneName(noteName);
      const now = Tone.now();
      sampler.triggerRelease(toneName, now);
      sampler.triggerAttack(toneName, now, velocity);
    },
    [Tone, sampler],
  );

  const releaseNotes = useCallback(
    (noteNames: readonly string[]) => {
      if (!Tone || !sampler) return;
      sampler.triggerRelease(noteNames.map(toToneName), Tone.now());
    },
    [Tone, sampler],
  );

  const stopAllNotes = useCallback(() => {
    if (Tone && sampler) sampler.releaseAll(Tone.now());
  }, [Tone, sampler]);

  const retry = useCallback(() => setAttempt((previous) => previous + 1), []);

  return {
    sampler,
    progress: bank.loadedCount / notes.length,
    hasFailed: bank.hasFailed,
    retry,
    playNote,
    releaseNotes,
    stopAllNotes,
  };
}
