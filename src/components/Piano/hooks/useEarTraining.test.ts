import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { generateNotes } from "@/lib/note";
import { useEarTraining } from "./useEarTraining";

const notes = generateNotes(3, 4);

function setup() {
  const playNote = vi.fn();
  const releaseNotes = vi.fn();
  const { result } = renderHook(() =>
    useEarTraining({ notes, tonic: 0, scale: "major", playNote, releaseNotes }),
  );
  return { result, playNote, releaseNotes };
}

beforeEach(() => {
  vi.useFakeTimers();
  // Picks the third of the eight C major notes, E3.
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("useEarTraining", () => {
  it("only asks for notes in the scale", () => {
    const { result } = setup();

    expect(result.current.candidateCount).toBe(8);
  });

  it("plays Do before the mystery note, then waits for an answer", () => {
    const { result, playNote, releaseNotes } = setup();

    act(() => result.current.start());
    expect(result.current.state).toMatchObject({
      phase: "prompting",
      target: "E3",
    });

    act(() => vi.runAllTimers());

    expect(playNote.mock.calls.map(([name]) => name)).toEqual(["C3", "E3"]);
    expect(releaseNotes).toHaveBeenCalledWith(["E3"]);
    expect(result.current.state.phase).toBe("awaiting");
  });

  it("skips the reference when asked to", () => {
    const { result, playNote } = setup();

    act(() => result.current.setPlayReference(false));
    act(() => result.current.start());
    act(() => vi.runAllTimers());

    expect(playNote.mock.calls.map(([name]) => name)).toEqual(["E3"]);
  });

  it("marks a wrong key, then moves on after a right one", () => {
    const { result } = setup();
    act(() => result.current.start());
    act(() => vi.runAllTimers());

    act(() => result.current.handleNote("F3"));
    expect(result.current.state).toMatchObject({ phase: "wrong", guess: "F3" });

    act(() => result.current.handleNote("E3"));
    expect(result.current.state).toMatchObject({
      phase: "correct",
      guess: "E3",
    });

    act(() => vi.advanceTimersByTime(1200));
    expect(result.current.state.phase).toBe("prompting");
    expect(result.current.state.target).not.toBe("E3");
  });

  it("stops pending prompts when paused or stopped", () => {
    const { result, playNote } = setup();

    act(() => result.current.start());
    act(() => result.current.pause());
    act(() => vi.runAllTimers());
    expect(playNote).not.toHaveBeenCalled();
    expect(result.current.state).toMatchObject({
      phase: "ready",
      target: null,
    });

    act(() => result.current.stop());
    expect(result.current.state.phase).toBe("idle");
  });
});
