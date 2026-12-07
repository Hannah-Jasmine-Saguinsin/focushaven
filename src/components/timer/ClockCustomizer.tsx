import { useEffect, useRef, useState, type ReactNode } from "react";
import { clockPresets, useStudioStore, type ClockAppearance } from "../../stores/useStudioStore";
import "./ClockCustomizer.css";

const fields: [keyof ClockAppearance, string][] = [
  ["casing", "Casing"],
  ["bezel", "Front plate"],
  ["screen", "Screen"],
  ["digits", "Digits"],
  ["buttons", "Buttons"],
  ["accent", "Trim"],
];

export function ClockAppearanceControls() {
  const appearance = useStudioStore((state) => state.clock);
  const update = useStudioStore((state) => state.setClock);
  const reset = useStudioStore((state) => state.resetClock);

  return (
    <>
      <div className="clock-presets" role="group" aria-label="Clock presets">
        {Object.entries(clockPresets).map(([name, preset]) => (
          <button
            type="button"
            key={name}
            aria-pressed={fields.every(([key]) => appearance[key] === preset[key])}
            onClick={() => update(preset)}
          >
            <span aria-hidden="true" style={{ background: preset.casing }} />
            {name}
          </button>
        ))}
      </div>
      <div className="clock-colors">
        {fields.map(([key, label]) => (
          <label key={key}>
            {label}
            <input type="color" value={appearance[key]} onChange={(event) => update({ [key]: event.currentTarget.value })} />
          </label>
        ))}
      </div>
      <button type="button" className="clock-pill" onClick={reset}>Reset appearance</button>
    </>
  );
}

export default function ClockCustomizer({ durations, close }: { durations: ReactNode; close: () => void }) {
  const [tab, setTab] = useState<"appearance" | "duration">("appearance");
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeButton.current?.focus();
    function onEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented) close();
    }
    window.addEventListener("keydown", onEscape);
    return () => window.removeEventListener("keydown", onEscape);
  }, [close]);

  return (
    <section className="clock-customizer" id="clock-customizer" aria-label="Customize clock">
      <header>
        <div>
          <h3>Make it yours.</h3>
          <p>Your little focus companion.</p>
        </div>
        <button ref={closeButton} type="button" className="clock-close" aria-label="Close customization" onClick={close}>
          ×
        </button>
      </header>
      <div className="clock-tabs" role="group" aria-label="Clock customization category">
        <button type="button" aria-pressed={tab === "appearance"} onClick={() => setTab("appearance")}>Appearance</button>
        <button type="button" aria-pressed={tab === "duration"} onClick={() => setTab("duration")}>Duration</button>
      </div>
      {tab === "appearance" ? <ClockAppearanceControls /> : durations}
    </section>
  );
}
