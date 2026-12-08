import { useEffect } from "react";
import { useTimerStore } from "../stores/timerStore";
import { usePreferencesStore } from "../stores/preferencesStore";
import { useAudioStore } from "../stores/audioStore";
import { audioEngine } from "../audio/audioEngine";
import { notifyCompletion } from "../features/settings/notifications";

export function useTimerEngine() {
  const running = useTimerStore(
    (state) => state.running
  );

  const tick = useTimerStore(
    (state) => state.tick
  );

  useEffect(() => useTimerStore.subscribe((state, previous) => {
    if (!previous.running || state.sessions.length <= previous.sessions.length) return;
    const { completionSound, notifications } = usePreferencesStore.getState();
    if (completionSound) {
      const { masterVolume, muted } = useAudioStore.getState();
      if (!muted) audioEngine.playCompletion(masterVolume);
    }
    if (notifications) notifyCompletion();
  }), []);

  useEffect(() => {
    if (!running) return;

    tick();

    const interval = window.setInterval(
      tick,
      250
    );

    return () => {
      window.clearInterval(interval);
    };
  }, [running, tick]);
}
