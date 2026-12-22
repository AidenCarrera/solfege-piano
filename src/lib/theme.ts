import { getContrastColor } from "./colorUtils";
import { SETTINGS_STORAGE_KEY } from "./settings";

/**
 * Applies a stored background before the first paint. Self-contained because
 * THEME_SCRIPT copies its source into an inline script.
 */
export function applyStoredTheme(
  storageKey: string,
  contrastColor: typeof getContrastColor,
) {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return;

    const bgColor: unknown = JSON.parse(raw).bgColor;
    if (typeof bgColor !== "string" || !/^#[0-9a-f]{6}$/i.test(bgColor)) return;

    const { style } = document.documentElement;
    style.setProperty("--background", bgColor);
    style.setProperty("--foreground", contrastColor(bgColor));
  } catch {
    // CSS defaults remain active when storage is unavailable.
  }
}

export const THEME_SCRIPT = `(${applyStoredTheme})(${JSON.stringify(SETTINGS_STORAGE_KEY)}, ${getContrastColor})`;
