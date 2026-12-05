import { create } from "zustand";
import { persist } from "zustand/middleware";

import type {
  SoundType,
} from "../audio/soundGenerators";

export const soundTypes: SoundType[] = [
  "rain",
  "fireplace",
  "ocean",
  "brownNoise",
];

export const presets = {
  rainyDay: {
    rain: 0.7,
    fireplace: 0,
    ocean: 0.15,
    brownNoise: 0,
  },

  cozyEvening: {
    rain: 0.3,
    fireplace: 0.65,
    ocean: 0,
    brownNoise: 0.1,
  },

  deepFocus: {
    rain: 0,
    fireplace: 0,
    ocean: 0,
    brownNoise: 0.6,
  },
};

interface AudioState {
  volumes: Record<SoundType, number>;
  masterVolume: number;
  muted: boolean;
  enabled: boolean;

  setVolume: (
    type: SoundType,
    volume: number
  ) => void;

  setMasterVolume: (volume: number) => void;
  toggleMute: () => void;
  setEnabled: (enabled: boolean) => void;

  applyPreset: (
    preset: keyof typeof presets
  ) => void;
}

export const useAudioStore = create<AudioState>()(
  persist(
    (set) => ({
      volumes: {
        rain: 0,
        fireplace: 0,
        ocean: 0,
        brownNoise: 0,
      },

      masterVolume: 0.5,
      muted: false,
      enabled: false,

      setVolume: (type, volume) =>
        set((state) => ({
          volumes: {
            ...state.volumes,
            [type]: Math.max(
              0,
              Math.min(1, volume)
            ),
          },
        })),

      setMasterVolume: (volume) =>
        set({
          masterVolume: Math.max(
            0,
            Math.min(1, volume)
          ),
        }),

      toggleMute: () =>
        set((state) => ({
          muted: !state.muted,
        })),

      setEnabled: (enabled) =>
        set({ enabled }),

      applyPreset: (preset) =>
        set({
          volumes: { ...presets[preset] },
        }),
    }),

    {
      name: "focushaven-audio",

      partialize: (state) => ({
        volumes: state.volumes,
        masterVolume: state.masterVolume,
        muted: state.muted,
      }),
    }
  )
);