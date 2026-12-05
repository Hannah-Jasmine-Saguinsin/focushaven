import { useState } from "react";
import RoomScene from "../scenes/RoomScene";
import PomodoroTimer from "../components/timer/PomodoroTimer";
import AmbientMixer from "../components/audio/AmbientMixer";

export default function Focus() {
  const [showAudio, setShowAudio] = useState(false);

  return (
    <section className="focus-page">
      <div className="timer-space">
        <PomodoroTimer />
      </div>

      <div className="room-space">
        <div className="room-canvas">
          <RoomScene />
        </div>

        <div className="room-caption">
          <h2>My workspace</h2>
          <p>Drag to explore your space</p>
        </div>
      </div>

      <button
        className={`audio-toggle ${showAudio ? "active" : ""}`}
        onClick={() => setShowAudio(!showAudio)}
        aria-expanded={showAudio}
      >
        Soundscape
      </button>

      {showAudio && (
        <div className="floating-audio">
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