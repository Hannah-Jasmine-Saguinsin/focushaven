import { audioEngine } from "../../audio/audioEngine";

import {
  useAudioStore,
  soundTypes,
} from "../../stores/audioStore";

import "./AmbientMixer.css";

const labels = {
  rain: {
    name: "Rain",
    description: "Soft rainfall",
  },
  fireplace: {
    name: "Fireplace",
    description: "Warm crackling",
  },
  ocean: {
    name: "Ocean",
    description: "Gentle waves",
  },
  brownNoise: {
    name: "Brown Noise",
    description: "Deep concentration",
  },
};

export default function AmbientMixer() {
  const {
    volumes,
    masterVolume,
    muted,
    enabled,
    setEnabled,
    setVolume,
    setMasterVolume,
    toggleMute,
    applyPreset,
  } = useAudioStore();

  async function toggleAudio() {
    if (enabled) {
      setEnabled(false);
      return;
    }

    try {
      if (await audioEngine.initialize()) setEnabled(true);
    } catch (error) {
      console.error(error);
    }
  }

  return (
    <section className="ambient-mixer">
      <div className="audio-eyebrow fh-eyebrow">
        AMBIENT STUDIO
      </div>

      <h2 className="fh-section-title">Soundscape.</h2>
      <p>A little atmosphere for your focus.</p>

      <div className="audio-status-row">
        <span className="audio-status">
          <span
            className={`status-light ${enabled ? "online" : ""}`}
          />

          {enabled ? "Audio active" : "Audio inactive"}
        </span>

        <button
          className="audio-power"
          onClick={toggleAudio}
        >
          {enabled ? "Pause" : "Enable audio"}
        </button>
      </div>

      {soundTypes.map((type) => (
        <label
          className="sound-control"
          key={type}
        >
          <span className="sound-name">
          <strong>{labels[type].name}</strong>
          <small>{labels[type].description}</small>
        </span>

          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={volumes[type]}
            onChange={(event) =>
              setVolume(
                type,
                Number(event.target.value)
              )
            }
          />

          <span>
            {Math.round(volumes[type] * 100)}%
          </span>
        </label>
      ))}

      <label className="sound-control">
        <span>Master Volume</span>

        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={masterVolume}
          onChange={(event) =>
            setMasterVolume(
              Number(event.target.value)
            )
          }
        />

        <span>
          {Math.round(masterVolume * 100)}%
        </span>
      </label>

      <button
        className={muted ? "active" : ""}
        onClick={toggleMute}
        >
        {muted ? "Unmute" : "Mute"}
      </button>

      <div className="sound-presets">
        <button
          onClick={() => applyPreset("rainyDay")}
        >
          Rainy Day
        </button>

        <button
          onClick={() => applyPreset("cozyEvening")}
        >
          Cozy Evening
        </button>

        <button
          onClick={() => applyPreset("deepFocus")}
        >
          Deep Focus
        </button>
      </div>
    </section>
  );
}
