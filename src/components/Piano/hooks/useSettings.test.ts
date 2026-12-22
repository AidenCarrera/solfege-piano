import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SETTINGS_STORAGE_KEY } from "@/lib/settings";

/** The store reads storage once per page load, so each test loads a new one. */
async function loadStore() {
  vi.resetModules();
  const { useSettings, updateSettings, resetSettings } =
    await import("./useSettings");
  const { result } = renderHook(() => useSettings());
  return { result, updateSettings, resetSettings };
}

function stored() {
  const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
  return raw === null ? null : JSON.parse(raw);
}

describe("useSettings", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.clear();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("starts from stored settings", async () => {
    window.localStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({ volume: 0.25, bgColor: "#123456" }),
    );

    const { result } = await loadStore();

    expect(result.current).toMatchObject({ volume: 0.25, bgColor: "#123456" });
  });

  it("applies a change at once and persists it when writes settle", async () => {
    const { result, updateSettings } = await loadStore();

    act(() => updateSettings({ startOctave: 2, endOctave: 6 }));
    expect(result.current).toMatchObject({ startOctave: 2, endOctave: 6 });
    expect(stored()).toBeNull();

    act(() => vi.runAllTimers());
    expect(stored()).toMatchObject({ startOctave: 2, endOctave: 6 });
  });

  it("coalesces a burst of slider changes into one write", async () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    const { updateSettings } = await loadStore();

    act(() => {
      for (let value = 1; value <= 20; value += 1) {
        updateSettings({ volume: value / 20 });
      }
    });
    act(() => vi.runAllTimers());

    expect(setItem).toHaveBeenCalledOnce();
    expect(stored().volume).toBe(1);
  });

  it("resets preferences but keeps the effect chain", async () => {
    const { result, updateSettings, resetSettings } = await loadStore();
    act(() =>
      updateSettings({
        volume: 0.1,
        bgColor: "#abcdef",
        labelsEnabled: false,
        pianoScale: 1.9,
        startOctave: 2,
        endOctave: 6,
      }),
    );
    const { effectChain } = result.current;

    act(() => resetSettings());

    expect(result.current).toMatchObject({
      volume: 0.75,
      bgColor: "#0f172a",
      labelsEnabled: true,
      pianoScale: null,
      startOctave: 3,
      endOctave: 4,
    });
    expect(result.current.effectChain).toBe(effectChain);

    act(() => vi.runAllTimers());
    expect(stored().volume).toBe(0.75);
  });

  it("keeps playing when storage is unavailable", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });
    const { result, updateSettings } = await loadStore();

    act(() => updateSettings({ volume: 0.3 }));

    expect(() => act(() => vi.runAllTimers())).not.toThrow();
    expect(result.current.volume).toBe(0.3);
  });
});
