import { create } from "zustand";
import { persist } from "zustand/middleware";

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
};

export type Preferences = typeof defaultPreferences;
type PreferencesState = Preferences & {
  setPreference: <K extends keyof Preferences>(key: K, value: Preferences[K]) => void;
};

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      ...defaultPreferences,
      setPreference: (key, value) => set((state) => ({ ...state, [key]: value })),
    }),
    { name: "focushaven-preferences" },
  ),
);
