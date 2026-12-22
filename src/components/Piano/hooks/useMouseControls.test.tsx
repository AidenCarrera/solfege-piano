import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useMouseControls } from "./useMouseControls";

const pressNote = vi.fn();
const releaseNote = vi.fn();

function Keyboard() {
  const mouseHandlers = useMouseControls(pressNote, releaseNote);

  return (
    <div {...mouseHandlers}>
      {["C3", "D3"].map((note) => (
        <button key={note} data-note-name={note}>
          <span>{note}</span>
        </button>
      ))}
    </div>
  );
}

describe("useMouseControls", () => {
  beforeEach(() => {
    pressNote.mockClear();
    releaseNote.mockClear();
    render(<Keyboard />);
  });

  it("holds a note until the button comes up, wherever that happens", () => {
    fireEvent.mouseDown(screen.getByText("C3"));
    expect(pressNote).toHaveBeenCalledExactlyOnceWith("C3");
    expect(releaseNote).not.toHaveBeenCalled();

    fireEvent.mouseUp(window);
    expect(releaseNote).toHaveBeenCalledExactlyOnceWith("C3");
  });

  it("ignores hover when the button is not held", () => {
    fireEvent.mouseOver(screen.getByText("C3"));

    expect(pressNote).not.toHaveBeenCalled();
  });

  it("hands off cleanly when dragging across keys", () => {
    fireEvent.mouseDown(screen.getByText("C3"));
    fireEvent.mouseOver(screen.getByText("D3"));

    expect(releaseNote).toHaveBeenCalledExactlyOnceWith("C3");
    expect(pressNote).toHaveBeenLastCalledWith("D3");
  });

  it("does not retrigger while moving within the key already held", () => {
    const label = screen.getByText("C3");

    fireEvent.mouseDown(label);
    fireEvent.mouseOver(label.parentElement!);

    expect(pressNote).toHaveBeenCalledOnce();
    expect(releaseNote).not.toHaveBeenCalled();
  });

  it("releases nothing when a click elsewhere on the page ends", () => {
    fireEvent.mouseUp(window);

    expect(releaseNote).not.toHaveBeenCalled();
  });

  it("releases when the page goes inactive mid-press", () => {
    fireEvent.mouseDown(screen.getByText("C3"));
    fireEvent.blur(window);

    expect(releaseNote).toHaveBeenCalledExactlyOnceWith("C3");
  });
});
