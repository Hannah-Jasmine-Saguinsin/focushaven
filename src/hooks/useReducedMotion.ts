import { useSyncExternalStore } from "react";
import { usePreferencesStore } from "../stores/preferencesStore";

const query = "(prefers-reduced-motion: reduce)";
const getSystemPreference = () => window.matchMedia(query).matches;

function subscribe(callback: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

export function useReducedMotion() {
  const systemPreference = useSyncExternalStore(subscribe, getSystemPreference);
  const preference = usePreferencesStore((state) => state.reducedMotion);
  return systemPreference || preference;
}
