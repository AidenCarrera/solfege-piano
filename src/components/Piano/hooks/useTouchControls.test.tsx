import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useTouchControls } from "./useTouchControls";

const pressNote = vi.fn();
const releaseNote = vi.fn();

function Keyboard() {
  const keyboardRef = useTouchControls(pressNote, releaseNote);

  return (
    <div ref={keyboardRef}>
      {["C3", "D3"].map((note) => (
        <button key={note} data-testid={note} data-note-name={note} />
      ))}
    </div>
  );
}

const touch = (identifier: number, target?: Element) => ({
  identifier,
  target,
  clientX: 0,
  clientY: 0,
});

describe("useTouchControls", () => {
  beforeEach(() => {
    pressNote.mockClear();
    releaseNote.mockClear();
  });

  it("plays a note on touch and releases it on lift", () => {
    render(<Keyboard />);
    const key = screen.getByTestId("C3");

    fireEvent.touchStart(key, { changedTouches: [touch(0, key)] });
    expect(pressNote).toHaveBeenCalledExactlyOnceWith("C3");
    expect(releaseNote).not.toHaveBeenCalled();

    fireEvent.touchEnd(key, { changedTouches: [touch(0)] });
    expect(releaseNote).toHaveBeenCalledExactlyOnceWith("C3");
  });

  it("cancels the touch so the tap is not replayed as a mouse press", () => {
    render(<Keyboard />);
    const key = screen.getByTestId("C3");

    const notPrevented = fireEvent.touchStart(key, {
      changedTouches: [touch(0, key)],
    });
    expect(notPrevented).toBe(false);
  });

  it("keeps a note sounding while a second finger still holds it", () => {
    render(<Keyboard />);
    const key = screen.getByTestId("C3");

    fireEvent.touchStart(key, { changedTouches: [touch(0, key)] });
    fireEvent.touchStart(key, { changedTouches: [touch(1, key)] });

    fireEvent.touchEnd(key, { changedTouches: [touch(0)] });
    expect(releaseNote).not.toHaveBeenCalled();

    fireEvent.touchEnd(key, { changedTouches: [touch(1)] });
    expect(releaseNote).toHaveBeenCalledExactlyOnceWith("C3");
  });

  it("plays each finger of a chord independently", () => {
    render(<Keyboard />);
    const low = screen.getByTestId("C3");
    const high = screen.getByTestId("D3");

    fireEvent.touchStart(low, { changedTouches: [touch(0, low)] });
    fireEvent.touchStart(high, { changedTouches: [touch(1, high)] });

    expect(pressNote).toHaveBeenCalledWith("C3");
    expect(pressNote).toHaveBeenCalledWith("D3");
  });

  it("swaps notes when a finger slides onto another key", () => {
    render(<Keyboard />);
    const from = screen.getByTestId("C3");
    const to = screen.getByTestId("D3");

    fireEvent.touchStart(from, { changedTouches: [touch(0, from)] });

    document.elementFromPoint = () => to;
    fireEvent.touchMove(from, { touches: [touch(0)] });

    expect(releaseNote).toHaveBeenCalledExactlyOnceWith("C3");
    expect(pressNote).toHaveBeenLastCalledWith("D3");
  });

  it("holds a note through a re-render", () => {
    const view = render(<Keyboard />);
    const key = screen.getByTestId("C3");

    fireEvent.touchStart(key, { changedTouches: [touch(0, key)] });
    view.rerender(<Keyboard />);
    expect(releaseNote).not.toHaveBeenCalled();

    fireEvent.touchEnd(key, { changedTouches: [touch(0)] });
    expect(releaseNote).toHaveBeenCalledExactlyOnceWith("C3");
  });

  it("releases sounding notes on unmount", () => {
    const view = render(<Keyboard />);
    const key = screen.getByTestId("C3");

    fireEvent.touchStart(key, { changedTouches: [touch(0, key)] });
    view.unmount();

    expect(releaseNote).toHaveBeenCalledExactlyOnceWith("C3");
  });
});
