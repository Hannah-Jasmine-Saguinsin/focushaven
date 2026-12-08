import { useState } from "react";
import { useNavigate } from "react-router-dom";
import InteractiveRoom from "../components/room/InteractiveRoom";
import { requestShortBreak, startOrResumeFocus } from "../components/room/roomActions";
import PomodoroTimer from "../components/timer/PomodoroTimer";
import AmbientMixer from "../components/audio/AmbientMixer";

export default function Focus() {
  const [showAudio, setShowAudio] = useState(false);
  const navigate = useNavigate();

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
        className={`audio-toggle ${showAudio ? "active" : ""}`}
        onClick={() => setShowAudio(!showAudio)}
        aria-expanded={showAudio}
      >
        Soundscape
      </button>

      {showAudio && (
        <div className="floating-audio" role="region" aria-label="Soundscape" tabIndex={0}>
          <button
            className="audio-close"
            onClick={() => setShowAudio(false)}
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
