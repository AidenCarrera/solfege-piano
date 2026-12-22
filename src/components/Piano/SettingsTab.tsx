import { Volume1, Volume2, VolumeX } from "lucide-react";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import {
  OCTAVE_RANGES,
  SHORT_SCREEN_OCTAVE_RANGES,
  SHORT_SCREEN_QUERY,
} from "@/lib/config";
import { PIANO_SCALE } from "@/lib/fitScale";
import type { PianoSettings } from "@/lib/settings";
import { Field, Segmented, Slider, ToggleChip } from "@/components/ui/controls";
import { BackgroundPicker } from "./BackgroundPicker";
import { MidiControl } from "./MidiControl";
import type { MidiInput } from "./hooks/useMidiInput";
import { updateSettings, useSettings } from "./hooks/useSettings";

interface SettingsTabProps {
  midi: MidiInput;
  pianoScale: number;
  onKeyboardChange: (patch: Partial<PianoSettings>) => void;
}

export function SettingsTab({
  midi,
  pianoScale,
  onKeyboardChange,
}: SettingsTabProps) {
  const settings = useSettings();
  const { volume } = settings;
  const volumePercent = Math.round(volume * 100);
  const VolumeIcon = volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  const isShortScreen = useMediaQuery(SHORT_SCREEN_QUERY);
  const ranges = isShortScreen ? SHORT_SCREEN_OCTAVE_RANGES : OCTAVE_RANGES;
  const isSolfegeVoice = settings.soundType === "Solfege";
  const isAutoScale = settings.pianoScale === null;

  return (
    <div className="grid gap-x-7 gap-y-4 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-3">
      <Field label="Volume" htmlFor="piano-volume" value={`${volumePercent}%`}>
        <div className="flex h-8 items-center gap-2.5">
          <VolumeIcon
            size={16}
            className="shrink-0 text-ui-muted"
            aria-hidden="true"
          />
          <Slider
            id="piano-volume"
            min={0}
            max={1}
            step={0.01}
            value={volume}
            onChange={(value) => updateSettings({ volume: value })}
            aria-valuetext={`${volumePercent} percent`}
          />
        </div>
      </Field>

      {/* The label row has a fixed height, so the note never refits the keyboard. */}
      <Field
        label="Octave range"
        action={
          isSolfegeVoice && (
            <span className="text-[11px] text-ui-subtle">
              Solfege voice: 1 octave
            </span>
          )
        }
      >
        <Segmented
          label="Octave range"
          size="sm"
          disabled={isSolfegeVoice}
          value={ranges.find(
            ({ startOctave, endOctave }) =>
              startOctave === settings.startOctave &&
              endOctave === settings.endOctave,
          )}
          // Refit after changing the number of keys.
          onChange={(range) => onKeyboardChange({ ...range, pianoScale: null })}
          options={ranges.map((range) => {
            const octaves = range.endOctave - range.startOctave;
            return {
              value: range,
              label: `C${range.startOctave}–C${range.endOctave}`,
              title: `${octaves} octave${octaves > 1 ? "s" : ""}`,
            };
          })}
        />
      </Field>

      <Field
        label="Zoom"
        htmlFor="piano-zoom"
        value={isAutoScale ? "Auto" : `${pianoScale.toFixed(2)}×`}
        action={
          !isAutoScale && (
            <button
              type="button"
              onClick={() => updateSettings({ pianoScale: null })}
              className="rounded-md px-1.5 py-px text-[11px] font-semibold text-accent transition-colors hover:bg-ui-surface-hover"
              title="Zoom the keyboard to fit the screen"
            >
              Fit
            </button>
          )
        }
      >
        <div className="flex h-8 items-center">
          <Slider
            id="piano-zoom"
            min={PIANO_SCALE.MIN}
            max={PIANO_SCALE.MAX}
            step={PIANO_SCALE.STEP}
            value={pianoScale}
            onChange={(value) => updateSettings({ pianoScale: value })}
            aria-valuetext={`${pianoScale.toFixed(2)} times`}
          />
        </div>
      </Field>

      <Field label="Show">
        <div className="grid grid-cols-2 gap-1.5">
          <ToggleChip
            pressed={settings.solfegeEnabled}
            onChange={(value) => updateSettings({ solfegeEnabled: value })}
          >
            Solfege
          </ToggleChip>
          <ToggleChip
            pressed={settings.noteNamesEnabled}
            onChange={(value) => updateSettings({ noteNamesEnabled: value })}
          >
            Note names
          </ToggleChip>
          <ToggleChip
            pressed={settings.labelsEnabled}
            onChange={(value) => updateSettings({ labelsEnabled: value })}
          >
            Shortcuts
          </ToggleChip>
          <ToggleChip
            pressed={settings.displayEnabled}
            onChange={(value) => updateSettings({ displayEnabled: value })}
            title="The note readout and Sustain button above the keys. Space and a MIDI pedal still toggle sustain."
          >
            Note display
          </ToggleChip>
        </div>
      </Field>

      <Field label="Background">
        <BackgroundPicker
          color={settings.bgColor}
          onChange={(bgColor) => updateSettings({ bgColor })}
        />
      </Field>

      <Field
        label="MIDI keyboard"
        hint={
          midi.supported && midi.status !== "connected"
            ? "Velocity and the sustain pedal are supported"
            : undefined
        }
      >
        <MidiControl midi={midi} />
      </Field>
    </div>
  );
}
