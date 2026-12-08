import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import InteractiveRoom from "../components/room/InteractiveRoom";
import { requestShortBreak, startOrResumeFocus } from "../components/room/roomActions";
import PomodoroTimer from "../components/timer/PomodoroTimer";
import AmbientMixer from "../components/audio/AmbientMixer";

export default function Focus() {
  const [showAudio, setShowAudio] = useState(false);
  const audioTrigger = useRef<HTMLButtonElement>(null);
  const audioClose = useRef<HTMLButtonElement>(null);
  const navigate = useNavigate();

  function closeAudio() {
    setShowAudio(false);
    audioTrigger.current?.focus();
  }

  useEffect(() => {
    if (!showAudio) return;
    audioClose.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) closeAudio();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showAudio]);

  return (
    <section className="focus-page fh-scroll" tabIndex={0} aria-labelledby="focus-title">
      <div className="timer-space">
        <PomodoroTimer />
      </div>

      <div className="room-space">
        <InteractiveRoom focusActions={{
          openNotes: () => { void navigate("/notes"); },
          openTasks: () => { void navigate("/tasks"); },
          startOrResumeFocus,
          requestShortBreak,
        }} />
      </div>

      <button
        type="button"
        ref={audioTrigger}
        className={`audio-toggle ${showAudio ? "active" : ""}`}
        onClick={() => setShowAudio(!showAudio)}
        aria-expanded={showAudio}
        aria-controls={showAudio ? "soundscape-panel" : undefined}
      >
        Soundscape
      </button>

      {showAudio && (
        <div id="soundscape-panel" className="floating-audio" role="region" aria-label="Soundscape" tabIndex={0}>
          <button
            type="button"
            ref={audioClose}
            className="audio-close"
            onClick={closeAudio}
            aria-label="Close soundscape"
          >
            ×
          </button>

          <AmbientMixer />
        </div>
      )}
    </section>
  );
}
