import { act, fireEvent, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useToneEngine } from "./useToneEngine";

const mocks = vi.hoisted(() => {
  const contextState = { value: "suspended" as AudioContextState };
  return {
    contextState,
    start: vi.fn(async () => {
      contextState.value = "running";
    }),
    warmUpSource: { connect: vi.fn(), start: vi.fn(), buffer: null },
  };
});

vi.mock("tone", () => {
  const rawContext = {
    sampleRate: 44100,
    destination: {},
    createBuffer: vi.fn(() => ({})),
    createBufferSource: vi.fn(() => mocks.warmUpSource),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    get state() {
      return mocks.contextState.value;
    },
  };
  const context = {
    lookAhead: 0,
    rawContext,
    get state() {
      return mocks.contextState.value;
    },
  };

  return {
    getContext: () => context,
    getTransport: vi.fn(),
    start: mocks.start,
    Limiter: class {
      connect = vi.fn();
      dispose = vi.fn();
    },
  };
});

describe("useToneEngine", () => {
  beforeEach(() => {
    mocks.contextState.value = "suspended";
    mocks.start.mockClear();
    mocks.warmUpSource.start.mockClear();
  });
  afterEach(() => vi.useRealTimers());

  it("loads on its own but stays silent until the user interacts", async () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useToneEngine());
    expect(result.current.isStarted).toBe(false);

    act(() => vi.advanceTimersByTime(1500));
    vi.useRealTimers();

    await waitFor(() => expect(result.current.engine).not.toBeNull());
    expect(mocks.start).not.toHaveBeenCalled();
  });

  it("loads and unlocks from a single gesture", async () => {
    renderHook(() => useToneEngine());

    fireEvent.pointerDown(window);

    await waitFor(() => expect(mocks.start).toHaveBeenCalledOnce());
    // Starting the output device early keeps its latency off the first note.
    await waitFor(() => expect(mocks.warmUpSource.start).toHaveBeenCalled());
  });
});
