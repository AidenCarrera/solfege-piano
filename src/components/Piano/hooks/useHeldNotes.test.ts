import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { generateNotes } from "@/lib/note";
import { useHeldNotes } from "./useHeldNotes";

const notes = generateNotes(3, 4);

function setup() {
  const player = {
    playNote: vi.fn(),
    releaseNotes: vi.fn(),
    stopAllNotes: vi.fn(),
  };
  const { result } = renderHook(() => useHeldNotes({ notes, ...player }));
  return { result, ...player };
}

function space(
  type: "keydown" | "keyup",
  target: EventTarget = window,
  init: KeyboardEventInit = {},
) {
  const event = new KeyboardEvent(type, {
    code: "Space",
    key: " ",
    bubbles: true,
    cancelable: true,
    ...init,
  });
  act(() => {
    target.dispatchEvent(event);
  });
  return event;
}

describe("held keys", () => {
  it("sounds and lights a note for as long as its key is down", () => {
    const { result, playNote, releaseNotes } = setup();

    act(() => result.current.pressNote("C3", 0.5));
    expect(playNote).toHaveBeenCalledWith("C3", 0.5);
    expect([...result.current.heldNotes]).toEqual(["C3"]);

    act(() => result.current.releaseNote("C3"));
    expect(releaseNotes).toHaveBeenCalledWith(["C3"]);
    expect(result.current.heldNotes.size).toBe(0);
  });

  it("leaves other keys held when one is released", () => {
    const { result } = setup();

    act(() => {
      result.current.pressNote("C3");
      result.current.pressNote("E3");
      result.current.releaseNote("E3");
    });

    expect([...result.current.heldNotes]).toEqual(["C3"]);
  });

  it("stops and clears everything at once", () => {
    const { result, stopAllNotes } = setup();

    act(() => result.current.pressNote("C3"));
    act(() => result.current.releaseEverything());

    expect(stopAllNotes).toHaveBeenCalledOnce();
    expect(result.current.heldNotes.size).toBe(0);
  });
});

describe("sustain pedal", () => {
  it("lets released notes ring until the pedal lifts", () => {
    const { result, releaseNotes } = setup();

    act(() => result.current.setSustain(true));
    act(() => result.current.pressNote("C3"));
    act(() => result.current.releaseNote("C3"));
    expect(releaseNotes).not.toHaveBeenCalled();

    act(() => result.current.setSustain(false));
    expect(releaseNotes).toHaveBeenCalledOnce();
    expect(releaseNotes.mock.calls[0]![0]).toContain("C3");
  });

  it("keeps notes whose keys are still held when the pedal lifts", () => {
    const { result, releaseNotes } = setup();

    act(() => result.current.setSustain(true));
    act(() => result.current.pressNote("C3"));
    act(() => result.current.setSustain(false));

    expect(releaseNotes.mock.calls[0]![0]).not.toContain("C3");
  });

  it("keeps up with messages that arrive between renders", () => {
    const { result, releaseNotes } = setup();

    act(() => {
      result.current.pressNote("C3");
      result.current.setSustain(true);
      result.current.releaseNote("C3");
    });

    expect(releaseNotes).not.toHaveBeenCalled();
  });

  it("ignores repeated pedal messages", () => {
    const { result, releaseNotes } = setup();

    act(() => {
      result.current.setSustain(true);
      result.current.setSustain(true);
      result.current.setSustain(false);
      result.current.setSustain(false);
    });

    expect(result.current.sustainActive).toBe(false);
    expect(releaseNotes).toHaveBeenCalledOnce();
  });

  it("toggles with the spacebar", () => {
    const { result } = setup();

    space("keydown");
    expect(result.current.sustainActive).toBe(true);

    space("keydown");
    expect(result.current.sustainActive).toBe(false);
  });

  it.each(["button", "select"])(
    "toggles instead of activating a focused %s",
    (tag) => {
      const { result } = setup();
      const control = document.createElement(tag);
      document.body.append(control);

      const down = space("keydown", control);
      const up = space("keyup", control);

      expect(result.current.sustainActive).toBe(true);
      expect(down.defaultPrevented).toBe(true);
      expect(up.defaultPrevented).toBe(true);
      control.remove();
    },
  );

  it("ignores held-down repeats without letting them scroll", () => {
    const { result } = setup();

    space("keydown");
    const repeat = space("keydown", window, { repeat: true });

    expect(result.current.sustainActive).toBe(true);
    expect(repeat.defaultPrevented).toBe(true);
  });

  it("leaves the spacebar to text fields", () => {
    const { result } = setup();
    const input = document.createElement("input");
    document.body.append(input);

    const down = space("keydown", input);

    expect(result.current.sustainActive).toBe(false);
    expect(down.defaultPrevented).toBe(false);
    input.remove();
  });
});
