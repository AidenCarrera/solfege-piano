import { useLayoutEffect, useRef, useState } from "react";
import { SHORT_SCREEN_QUERY } from "@/lib/config";
import { fitScale, shortScreenFitScale } from "@/lib/fitScale";
import { useMediaQuery } from "@/hooks/useMediaQuery";

export interface PianoFit {
  scale: number;
  /** Natural size of the keys, before scaling. */
  width: number;
  height: number;
}

/**
 * Measures the unscaled keyboard against a stable viewport probe.
 * Short screens constrain width only because they scroll vertically.
 * `fit` is null until the first measurement.
 */
export function useFitScale() {
  const [fit, setFit] = useState<PianoFit | null>(null);
  const isShortScreen = useMediaQuery(SHORT_SCREEN_QUERY);

  /** Stable probe that spans the viewport. */
  const viewportRef = useRef<HTMLDivElement>(null);
  /** Everything stacked above the piano. */
  const headerRef = useRef<HTMLDivElement>(null);
  /** Unscaled cabinet around the keys. */
  const frameRef = useRef<HTMLDivElement>(null);
  /** Layout box that holds the scaled keys. */
  const boxRef = useRef<HTMLDivElement>(null);
  /** Unscaled keys. */
  const contentRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const header = headerRef.current;
    const frame = frameRef.current;
    const box = boxRef.current;
    const content = contentRef.current;
    if (!viewport || !header || !frame || !box || !content) return;

    const measure = () => {
      const width = content.offsetWidth;
      const height = content.offsetHeight;
      // The cabinet tracks the box, so their difference is constant chrome.
      const chrome = {
        width: frame.offsetWidth - box.offsetWidth,
        height: frame.offsetHeight - box.offsetHeight,
      };
      const scale = isShortScreen
        ? shortScreenFitScale(viewport.clientWidth, width, chrome)
        : fitScale(
            viewport.clientWidth,
            viewport.clientHeight - header.offsetHeight,
            width,
            height,
            chrome,
          );

      setFit((previous) =>
        previous?.scale === scale &&
        previous.width === width &&
        previous.height === height
          ? previous
          : { scale, width, height },
      );
    };

    measure();

    const observer = new ResizeObserver(measure);
    [viewport, header, frame, content].forEach((element) =>
      observer.observe(element),
    );
    return () => observer.disconnect();
  }, [isShortScreen]);

  return { fit, viewportRef, headerRef, frameRef, boxRef, contentRef };
}
