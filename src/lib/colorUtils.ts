/**
 * Black or white, whichever has more WCAG contrast with a #rrggbb color.
 * Self-contained because THEME_SCRIPT copies its source into an inline script.
 */
export function getContrastColor(hexColor: string): string {
  const channel = (offset: number) => {
    const value = parseInt(hexColor.slice(offset, offset + 2), 16) / 255;
    return value <= 0.03928
      ? value / 12.92
      : Math.pow((value + 0.055) / 1.055, 2.4);
  };
  const luminance =
    0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);

  const whiteContrast = 1.05 / (luminance + 0.05);
  const blackContrast = (luminance + 0.05) / 0.05;
  return blackContrast >= whiteContrast ? "#000000" : "#ffffff";
}
