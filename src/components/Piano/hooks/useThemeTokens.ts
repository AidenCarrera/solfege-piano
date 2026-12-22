import { useEffect } from "react";
import { getContrastColor } from "@/lib/colorUtils";

export function useThemeTokens(bgColor: string): void {
  useEffect(() => {
    const { style } = document.documentElement;
    style.setProperty("--background", bgColor);
    style.setProperty("--foreground", getContrastColor(bgColor));
  }, [bgColor]);
}
