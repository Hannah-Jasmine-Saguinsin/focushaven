import { create } from "zustand";
import { persist } from "zustand/middleware";
import { localPersistence } from "./localPersistence";
import { defaultAppearance, normalizeAppearance } from "../lib/appearance";

export const qualityDpr = {
  Low: [1, 1],
  Balanced: [1, 1.5],
  High: [1, 2],
} satisfies Record<string, [number, number]>;

export type Quality = keyof typeof qualityDpr;

export const defaultPreferences = {
  autoBreak: false,
  autoFocus: false,
  completionSound: true,
  notifications: false,
  quality: "Balanced" as Quality,
  shadows: true,
  reducedMotion: false,
  appearance: defaultAppearance,
};

export type Preferences = typeof defaultPreferences;
type PreferencesState = Preferences & {
  setPreference: <K extends keyof Preferences>(key: K, value: Preferences[K]) => void;
};

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      ...defaultPreferences,
      setPreference: (key, value) => set(key === "appearance"
        ? { appearance: normalizeAppearance(value) }
        : { [key]: value }),
    }),
    {
      name: "focushaven-preferences",
      storage: localPersistence("preferences"),
      merge: (persisted, current) => {
        const saved = persisted as Partial<Preferences> | undefined;
        return { ...current, ...saved, appearance: normalizeAppearance(saved?.appearance) };
      },
    },
  ),
);
