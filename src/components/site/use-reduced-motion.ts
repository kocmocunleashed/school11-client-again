import { useSyncExternalStore } from "react";

const motionQuery = "(prefers-reduced-motion: reduce)";
export const prefersReducedMotion = () => window.matchMedia(motionQuery).matches;

function subscribe(onChange: () => void) {
  const query = window.matchMedia(motionQuery);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

export function useReducedMotion() {
  return useSyncExternalStore(subscribe, prefersReducedMotion, () => true);
}
