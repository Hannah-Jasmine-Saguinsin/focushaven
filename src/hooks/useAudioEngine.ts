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
    audioEngine.setMasterVolume(muted ? 0 : masterVolume);
    if (!enabled) {
      audioEngine.stopAll();
      return;
    }

    let cancelled = false;

    async function synchronize() {
      try {
        const ready = await audioEngine.initialize();
        if (cancelled || !ready || !useAudioStore.getState().enabled) return;

        audioEngine.setMasterVolume(
          muted ? 0 : masterVolume
        );

        for (const type of soundTypes) {
          if (volumes[type] > 0) {
            audioEngine.play(
              type,
              volumes[type]
            );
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
