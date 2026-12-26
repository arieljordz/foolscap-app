import { useEffect } from "react";

/** Runs `refresh` whenever the user comes back to this window. */
export function useOnFocus(refresh: () => void) {
  useEffect(() => {
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [refresh]);
}
