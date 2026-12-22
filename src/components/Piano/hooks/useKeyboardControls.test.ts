import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { generateNotes } from "@/lib/note";
import { useKeyboardControls } from "./useKeyboardControls";

function setup(notes = generateNotes(3, 4)) {
  const pressNote = vi.fn();
  const releaseNote = vi.fn();
  const view = renderHook(
    ({ currentNotes }) =>
      useKeyboardControls(currentNotes, pressNote, releaseNote),
    { initialProps: { currentNotes: notes } },
  );
  return { ...view, pressNote, releaseNote };
}

function press(
  key: string,
  init: KeyboardEventInit = {},
  target: EventTarget = window,
) {
  act(() => {
    target.dispatchEvent(
      new KeyboardEvent("keydown", {
        key,
        code: key,
        bubbles: true,
        cancelable: true,
        ...init,
      }),
    );
  });
}

function release(key: string, code = key) {
  act(() => {
    window.dispatchEvent(new KeyboardEvent("keyup", { key, code }));
  });
}

describe("useKeyboardControls", () => {
  it("plays the note mapped to a key", () => {
    const { pressNote } = setup();

    press("z");

    expect(pressNote).toHaveBeenCalledExactlyOnceWith("C3");
  });

  it("plays notes from the extended right-side keys", () => {
    const { pressNote } = setup(generateNotes(2, 6));

    press("'");
    press("]");

    expect(pressNote).toHaveBeenCalledWith("F4");
    expect(pressNote).toHaveBeenCalledWith("G5");
  });

  it("keeps an aliased note held until both keyboard keys are released", () => {
    const { pressNote, releaseNote } = setup(generateNotes(3, 5));

    press("q");
    press(",");

    expect(pressNote).toHaveBeenCalledExactlyOnceWith("C4");

    release("q");
    expect(releaseNote).not.toHaveBeenCalled();

    release(",");
    expect(releaseNote).toHaveBeenCalledExactlyOnceWith("C4");
  });

  it("ignores auto-repeat so a held key retriggers only once", () => {
    const { pressNote } = setup();

    press("z");
    press("z", { repeat: true });
    press("z", { repeat: true });

    expect(pressNote).toHaveBeenCalledOnce();
  });

  it("releases on key up and ignores a second release", () => {
    const { releaseNote } = setup();

    press("z");
    release("z");
    release("z");

    expect(releaseNote).toHaveBeenCalledExactlyOnceWith("C3");
  });

  it("releases a key whose character changed because of Shift", () => {
    const { releaseNote } = setup(generateNotes(3, 5));

    press("2", { code: "Digit2" });
    release("@", "Digit2");

    expect(releaseNote).toHaveBeenCalledExactlyOnceWith("Cs4");
  });

  it("leaves Space and modified shortcuts alone", () => {
    const { pressNote } = setup();

    press(" ", { code: "Space" });
    press("z", { ctrlKey: true });
    press("z", { metaKey: true });

    expect(pressNote).not.toHaveBeenCalled();
  });

  it("plays notes while a dropdown or button has focus", () => {
    const { pressNote } = setup();
    const select = document.createElement("select");
    const button = document.createElement("button");
    document.body.append(select, button);

    press("z", {}, select);
    press("x", {}, button);

    expect(pressNote).toHaveBeenCalledWith("C3");
    expect(pressNote).toHaveBeenCalledWith("D3");
    select.remove();
    button.remove();
  });

  it("leaves keys to text fields", () => {
    const { pressNote } = setup();
    const input = document.createElement("input");
    document.body.append(input);

    press("z", {}, input);

    expect(pressNote).not.toHaveBeenCalled();
    input.remove();
  });

  it("ignores keys with no mapped note", () => {
    const { pressNote } = setup();

    press("a");

    expect(pressNote).not.toHaveBeenCalled();
  });

  it("releases held notes when the page goes inactive", () => {
    const { releaseNote } = setup();

    press("z");
    act(() => {
      window.dispatchEvent(new Event("blur"));
    });

    expect(releaseNote).toHaveBeenCalledExactlyOnceWith("C3");
  });

  it("releases held notes when the octave range changes", () => {
    const { releaseNote, rerender } = setup();

    press("z");
    rerender({ currentNotes: generateNotes(2, 6) });

    expect(releaseNote).toHaveBeenCalledExactlyOnceWith("C3");
  });

  it("releases everything held on unmount", () => {
    const { releaseNote, unmount } = setup();

    press("z");
    press("x");
    unmount();

    expect(releaseNote).toHaveBeenCalledWith("C3");
    expect(releaseNote).toHaveBeenCalledWith("D3");
  });
});
