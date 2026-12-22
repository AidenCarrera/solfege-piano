import type { ReactNode, RefObject } from "react";
import { PIANO_INSET } from "@/lib/fitScale";
import type { PianoFit } from "./hooks/useFitScale";

interface CabinetProps {
  frameRef: RefObject<HTMLDivElement | null>;
  boxRef: RefObject<HTMLDivElement | null>;
  contentRef: RefObject<HTMLDivElement | null>;
  fit: PianoFit | null;
  scale: number;
  /** The display and pedal above the keys, or null to hide them. */
  rail: ReactNode;
  children: ReactNode;
}

/** The piano's body, with its keys scaled to fit. */
export function Cabinet({
  frameRef,
  boxRef,
  contentRef,
  fit,
  scale,
  rail,
  children,
}: CabinetProps) {
  // Render at natural size until the first measurement.
  const transition = fit ? "piano-scale-transition" : "";
  const boxStyle = fit
    ? { width: fit.width * scale, height: fit.height * scale }
    : undefined;
  const contentStyle = fit ? { transform: `scale(${scale})` } : undefined;

  return (
    <section
      aria-label="Piano"
      className="relative flex w-full shrink-0 flex-col"
      style={{
        paddingTop: PIANO_INSET.TOP_PX,
        // The footer follows the section and fills the rest of the inset.
        paddingBottom: PIANO_INSET.BOTTOM_PX - PIANO_INSET.FOOTER_PX,
      }}
    >
      {/* Safe centering keeps an oversized keyboard's left edge reachable. */}
      <div className="piano-scroll-region flex justify-center-safe overflow-x-auto">
        <div
          ref={frameRef}
          className={`piano-cabinet shrink-0 ${rail ? "" : "pt-3"}`}
        >
          {rail && <div className="cabinet-rail">{rail}</div>}
          <div className="cabinet-felt" />

          {/* Give the transformed keyboard an equally scaled layout box. */}
          <div
            ref={boxRef}
            className={`relative shrink-0 ${transition}`}
            style={boxStyle}
          >
            <div
              ref={contentRef}
              className={`w-max origin-top-left ${transition}`}
              style={contentStyle}
            >
              {children}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
