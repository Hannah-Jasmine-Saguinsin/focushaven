import { useEffect, useState } from "react";
import { repository } from "../../package.json";
import SettingsView from "../features/settings/SettingsView";
import { notificationPermission } from "../features/settings/notifications";
import { useAudioStore } from "../stores/audioStore";
import { usePreferencesStore } from "../stores/preferencesStore";
import { useTimerStore } from "../stores/timerStore";

export default function Settings() {
  const durations = useTimerStore((state) => state.durations);
  const cycleLength = useTimerStore((state) => state.cycleLength);
  const setDuration = useTimerStore((state) => state.setDuration);
  const setCycleLength = useTimerStore((state) => state.setCycleLength);
  const preferences = usePreferencesStore();
  const volume = useAudioStore((state) => state.masterVolume);
  const setVolume = useAudioStore((state) => state.setMasterVolume);
  const [permission, setPermission] = useState(notificationPermission);

  useEffect(() => {
    const refresh = () => setPermission(notificationPermission());
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, []);

  async function requestNotifications() {
    try {
      if (notificationPermission() === "default") await Notification.requestPermission();
    } finally {
      const actual = notificationPermission();
      setPermission(actual);
      preferences.setPreference("notifications", actual === "granted");
    }

    switch (notificationPermission()) {
      case "granted": return "Browser notifications enabled.";
      case "denied": return "Notifications are blocked in browser settings.";
      case "unsupported": return "Notifications are unavailable in this browser.";
      default: return "Notification permission was not granted.";
    }
  }

  return (
    <SettingsView
      timer={{ ...durations, cycleLength }}
      setTimer={(key, value) => key === "cycleLength" ? setCycleLength(value) : setDuration(key, value)}
      preferences={preferences}
      setPreference={preferences.setPreference}
      permission={permission}
      requestNotifications={requestNotifications}
      volume={volume}
      setVolume={setVolume}
      repoUrl={repository.url}
    />
  );
}
