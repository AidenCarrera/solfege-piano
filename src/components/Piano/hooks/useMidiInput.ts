import {
  useCallback,
  useEffect,
  useEffectEvent,
  useState,
  useSyncExternalStore,
} from "react";
import { parseMidiMessage } from "@/lib/midi";
import type { Note } from "@/lib/note";

export interface MidiInput {
  supported: boolean;
  status: "idle" | "connecting" | "connected" | "denied";
  devices: readonly string[];
  connect: () => void;
}

/** Listens to every input, including ones plugged in later. */
function listenToInputs(
  access: MIDIAccess,
  onMessage: (event: MIDIMessageEvent) => void,
  onDevicesChange: (deviceNames: string[]) => void,
) {
  const syncInputs = () => {
    const names: string[] = [];
    access.inputs.forEach((input) => {
      input.onmidimessage = onMessage;
      if (input.state === "connected") {
        names.push(input.name?.trim() || "MIDI device");
      }
    });
    onDevicesChange(names);
  };

  access.onstatechange = syncInputs;
  syncInputs();

  return () => {
    access.onstatechange = null;
    access.inputs.forEach((input) => {
      input.onmidimessage = null;
    });
  };
}

const subscribeNever = () => () => {};

/** Plays notes and works the pedal from a MIDI keyboard. */
export function useMidiInput(
  notes: readonly Note[],
  pressNote: (noteName: string, velocity: number) => void,
  releaseNote: (noteName: string) => void,
  setSustain: (isDown: boolean) => void,
): MidiInput {
  // Assume support on the server so the control does not flash on hydration.
  const supported = useSyncExternalStore(
    subscribeNever,
    () => typeof navigator.requestMIDIAccess === "function",
    () => true,
  );
  const [status, setStatus] = useState<MidiInput["status"]>("idle");
  const [access, setAccess] = useState<MIDIAccess | null>(null);
  const [devices, setDevices] = useState<string[]>([]);

  const handleMessage = useEffectEvent((event: MIDIMessageEvent) => {
    const message = parseMidiMessage(event.data);
    if (!message) return;
    if (message.type === "sustain") {
      setSustain(message.on);
      return;
    }

    const note = notes.find(({ midi }) => midi === message.note);
    if (!note) return;
    if (message.type === "noteon") pressNote(note.name, message.velocity);
    else releaseNote(note.name);
  });

  useEffect(() => {
    if (access) return listenToInputs(access, handleMessage, setDevices);
  }, [access]);

  const connect = useCallback(async () => {
    setStatus("connecting");
    try {
      setAccess(await navigator.requestMIDIAccess());
      setStatus("connected");
    } catch {
      setStatus("denied");
    }
  }, []);

  // Reconnect silently when the visitor already granted access.
  useEffect(() => {
    if (!supported || !navigator.permissions) return;
    let cancelled = false;

    navigator.permissions
      .query({ name: "midi" })
      .then((permission) => {
        if (!cancelled && permission.state === "granted") connect();
      })
      .catch(() => {
        // Browsers without a MIDI permission entry wait for the button.
      });

    return () => {
      cancelled = true;
    };
  }, [supported, connect]);

  return { supported, status, devices, connect };
}
