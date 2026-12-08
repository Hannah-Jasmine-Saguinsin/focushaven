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
    setEnabled,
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
        if (cancelled || !useAudioStore.getState().enabled) return;
        if (!ready) {
          setEnabled(false, "Audio was interrupted. Select Enable audio to continue.");
          return;
        }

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
      } catch {
        if (!cancelled) setEnabled(false, "Playback failed. Select Enable audio to try again.");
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
    setEnabled,
  ]);
}
