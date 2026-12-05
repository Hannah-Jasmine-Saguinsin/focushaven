import { useEffect } from "react";

import { audioEngine } from "../audio/audioEngine";

import {
  useAudioStore,
  soundTypes,
} from "../stores/audioStore";

export function useAudioEngine() {
  const {
    volumes,
    masterVolume,
    muted,
    enabled,
  } = useAudioStore();

  useEffect(() => {
    if (!enabled) {
      audioEngine.stopAll();
      return;
    }

    let cancelled = false;

    async function synchronize() {
      try {
        await audioEngine.initialize();

        if (cancelled) return;

        audioEngine.setMasterVolume(
          muted ? 0 : masterVolume
        );

        for (const type of soundTypes) {
          if (cancelled) return;

          if (volumes[type] > 0) {
            await audioEngine.play(
              type,
              volumes[type]
            );

            if (cancelled) return;
          } else {
            audioEngine.stop(type);
          }
        }
      } catch (error) {
        console.error(
          "Audio initialization failed:",
          error
        );
      }
    }

    void synchronize();

    return () => {
      cancelled = true;
    };
  }, [
    volumes,
    masterVolume,
    muted,
    enabled,
  ]);
}