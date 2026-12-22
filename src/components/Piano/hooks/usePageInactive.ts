import { useEffect, useEffectEvent } from "react";

// Covers desktop blur and mobile tab backgrounding.
export function usePageInactive(onInactive: () => void) {
  const handleBlur = useEffectEvent(() => onInactive());
  const handleVisibilityChange = useEffectEvent(() => {
    if (document.visibilityState === "hidden") onInactive();
  });

  useEffect(() => {
    window.addEventListener("blur", handleBlur);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.removeEventListener("blur", handleBlur);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);
}
