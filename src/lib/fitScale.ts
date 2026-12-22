export const PIANO_SCALE = {
  MIN: 0.5,
  MAX: 2,
  STEP: 0.01,

  DEFAULT: 1.65,

  // Auto-fit may shrink the keyboard, but never enlarge it past this size.
  FIT_MAX: 1.65,

  SHORT_SCREEN_FIT_MAX: 1,

  // Prefer slight horizontal overflow to undersized keys.
  SHORT_SCREEN_WIDTH_BOOST: 1.05,
};

export const PIANO_INSET = {
  TOP_PX: 16,
  // Also reserves room for the in-flow footer.
  BOTTOM_PX: 56,
  FOOTER_PX: 40,
  SIDE_RATIO: 0.03,
  SIDE_MIN_PX: 12,
  SIDE_MAX_PX: 72,
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function widthBetweenInsets(availableWidth: number): number {
  const { SIDE_RATIO, SIDE_MIN_PX, SIDE_MAX_PX } = PIANO_INSET;
  const inset = clamp(availableWidth * SIDE_RATIO, SIDE_MIN_PX, SIDE_MAX_PX);
  return availableWidth - inset * 2;
}

/** Unscaled space around the keys, such as the cabinet and its display. */
interface PianoChrome {
  width: number;
  height: number;
}

const NO_CHROME: PianoChrome = { width: 0, height: 0 };

export function fitScale(
  availableWidth: number,
  availableHeight: number,
  contentWidth: number,
  contentHeight: number,
  chrome: PianoChrome = NO_CHROME,
): number {
  // Unscaled inputs avoid feedback from the CSS transform.
  if (contentWidth <= 0 || contentHeight <= 0) return PIANO_SCALE.DEFAULT;

  const width = widthBetweenInsets(availableWidth) - chrome.width;
  const height =
    availableHeight -
    PIANO_INSET.TOP_PX -
    PIANO_INSET.BOTTOM_PX -
    chrome.height;

  return clamp(
    Math.min(width / contentWidth, height / contentHeight),
    PIANO_SCALE.MIN,
    PIANO_SCALE.FIT_MAX,
  );
}

// Short screens scroll vertically, so only width constrains the keyboard.
export function shortScreenFitScale(
  availableWidth: number,
  contentWidth: number,
  chrome: PianoChrome = NO_CHROME,
): number {
  if (contentWidth <= 0) return PIANO_SCALE.DEFAULT;

  const width = widthBetweenInsets(availableWidth) - chrome.width;
  return clamp(
    (width / contentWidth) * PIANO_SCALE.SHORT_SCREEN_WIDTH_BOOST,
    PIANO_SCALE.MIN,
    PIANO_SCALE.SHORT_SCREEN_FIT_MAX,
  );
}
