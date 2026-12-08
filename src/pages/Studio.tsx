import { useState } from "react";
import InteractiveRoom from "../components/room/InteractiveRoom";
import TimerScene from "../scenes/TimerScene";
import { ClockAppearanceControls } from "../components/timer/ClockCustomizer";
import {
  useStudioStore, presets, chairColors, lightingProfiles,
  type Chair, type Decor, type Lighting, type Preset,
} from "../stores/useStudioStore";
import "./studio.css";

const tabs = ["Furniture", "Materials", "Lighting", "Decor", "Clock"] as const;
type Tab = (typeof tabs)[number];

const woods = [["Honey", "#C79B60"], ["Walnut", "#966B48"], ["Birch", "#E3D0AD"], ["Ash", "#9D9C91"]];
const walls = [["Cream", "#F5EACB"], ["Sage", "#D6DEC8"], ["Rose", "#E9D1C8"], ["Mist", "#D5DCE5"]];
const floors = [["Sand", "#DFCAA0"], ["Oak", "#C7A77A"], ["Linen", "#E8DDC7"], ["Stone", "#A39A91"]];
const decorItems: [Decor, string][] = [
  ["plant", "Indoor plant"], ["lamp", "Desk lamp"], ["books", "Books"], ["mug", "Coffee mug"],
];

function Swatches({ label, options, value, onChange }: {
  label: string;
  options: string[][];
  value: string;
  onChange: (color: string) => void;
}) {
  return (
    <fieldset className="studio-field">
      <legend>{label}</legend>
      <div className="studio-swatches">
        {options.map(([name, color]) => (
          <button
            type="button" key={name} className="studio-swatch"
            aria-pressed={value === color} onClick={() => onChange(color)}
          >
            <span className="studio-color" style={{ background: color }} aria-hidden="true">
              {value === color ? "✓" : ""}
            </span>
            <span>{name}</span>
          </button>
        ))}
      </div>
      <label className="studio-custom-color">
        Custom color
        <input type="color" value={value} onChange={(event) => onChange(event.target.value.toUpperCase())} />
      </label>
    </fieldset>
  );
}

export default function Studio() {
  const [tab, setTab] = useState<Tab>("Furniture");
  const room = useStudioStore((state) => state.room);
  const update = useStudioStore((state) => state.update);
  const toggle = useStudioStore((state) => state.toggle);
  const applyPreset = useStudioStore((state) => state.applyPreset);
  const reset = useStudioStore((state) => state.reset);
  const clockSelected = tab === "Clock";

  return (
    <section className="studio-page fh-page fh-scroll" tabIndex={0} aria-labelledby="studio-title">
      <header className="studio-heading">
        <div>
          <p className="studio-eyebrow fh-eyebrow">YOUR PERSONAL SPACE</p>
          <h1 id="studio-title" className="fh-page-title">Make yourself at home.</h1>
          <p>A little world designed by you.</p>
        </div>
        <button type="button" className="studio-text-button" onClick={() => {
          if (window.confirm("Reset your workspace to Honey Haven?")) reset();
        }}>
          Reset room
        </button>
      </header>

      <div className="studio-layout">
        <div className="studio-stage" data-light={clockSelected ? undefined : room.lighting}>
          <div className="studio-stage-label fh-eyebrow">
            {clockSelected ? "CLOCK PREVIEW" : "LIVE WORKSPACE"} <span aria-hidden="true">●</span>
          </div>
          {clockSelected ? (
            <>
              <div className="studio-canvas"><TimerScene readOnly /></div>
              <div className="studio-stage-caption">
                <h2>My focus clock</h2>
                <p>Drag to rotate · Scroll or pinch to zoom</p>
              </div>
            </>
          ) : <InteractiveRoom />}
        </div>

        <aside className="studio-panel" aria-label="Workspace customization">
          <h2 className="fh-section-title">Make it yours.</h2>
          <p className="studio-muted">Small details, a space of your own.</p>
          <div className="studio-tabs" role="group" aria-label="Customization categories">
            {tabs.map((category) => (
              <button type="button" key={category} aria-pressed={tab === category} onClick={() => setTab(category)}>
                {category}
              </button>
            ))}
          </div>

          <div className="studio-options">
            {tab === "Furniture" && (
              <>
                <fieldset className="studio-field">
                  <legend>Office chair</legend>
                  <div className="studio-choices">
                    {(Object.keys(chairColors) as Chair[]).map((chair) => (
                      <button
                        type="button" key={chair} className="studio-choice"
                        aria-pressed={!room.chairColorOverride && room.chair === chair}
                        onClick={() => update({ chair })}
                      >
                        <svg viewBox="0 0 70 65" aria-hidden="true">
                          <rect x="19" y="5" width="30" height="33" rx="8" fill={chairColors[chair]} />
                          <rect x="15" y="32" width="40" height="12" rx="5" fill={chairColors[chair]} />
                          <path d="M35 44 V55 M18 60 L35 54 L52 60" stroke="#655B49" strokeWidth="4" strokeLinecap="round" />
                        </svg>
                        {chair}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <Swatches label="Wood finish" options={woods} value={room.wood} onChange={(wood) => update({ wood })} />
              </>
            )}

            {tab === "Materials" && (
              <>
                <Swatches label="Wall color" options={walls} value={room.wall} onChange={(wall) => update({ wall })} />
                <Swatches label="Floor color" options={floors} value={room.floor} onChange={(floor) => update({ floor })} />
              </>
            )}

            {tab === "Lighting" && (
              <fieldset className="studio-field">
                <legend>Room atmosphere</legend>
                <div className="studio-choices">
                  {(Object.keys(lightingProfiles) as Lighting[]).map((lighting) => (
                    <button
                      type="button" key={lighting} className="studio-choice"
                      aria-pressed={room.lighting === lighting} onClick={() => update({ lighting })}
                    >
                      <span className="studio-light-sample" data-light={lighting} />
                      {lighting}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}

            {tab === "Decor" && (
              <div>
                {decorItems.map(([key, label]) => (
                  <label className="studio-toggle" key={key}>
                    {label}
                    <input type="checkbox" checked={room.decor[key]} onChange={() => toggle(key)} />
                    <span className="studio-switch" aria-hidden="true" />
                  </label>
                ))}
              </div>
            )}

            {clockSelected && <ClockAppearanceControls />}
          </div>
          <div className="studio-saved" role="status">Changes saved on this device</div>
        </aside>
      </div>

      <section className="studio-presets">
        <div>
          <h2 className="fh-section-title">Find your atmosphere.</h2>
          <p>Start with a preset, then make it yours.</p>
        </div>
        <div className="studio-preset-grid">
          {(Object.keys(presets) as Preset[]).map((name) => {
            const preset = presets[name];
            const active = !room.chairColorOverride &&
              room.wood === preset.wood && room.wall === preset.wall &&
              room.floor === preset.floor && room.chair === preset.chair &&
              room.lighting === preset.lighting &&
              decorItems.every(([key]) => room.decor[key] === preset.decor[key]);

            return (
              <button
                type="button" key={name} className="studio-preset"
                aria-pressed={active} onClick={() => applyPreset(name)}
              >
                <span
                  className="studio-preset-art"
                  style={{ background: `linear-gradient(145deg, ${preset.wall} 0%, ${preset.wall} 48%, ${preset.floor} 49%, ${preset.wood} 100%)` }}
                >
                  <span className="studio-mini-desk" style={{ background: preset.wood }} />
                  <span className="studio-mini-screen" />
                  <span className="studio-mini-chair" style={{ background: chairColors[preset.chair] }} />
                </span>
                <span className="studio-preset-name">{name}{active && <small>Active</small>}</span>
                <span className="studio-palette" aria-hidden="true">
                  {[preset.wall, preset.floor, preset.wood, chairColors[preset.chair]].map((color, index) => (
                    <i key={index} style={{ background: color }} />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </section>
  );
}
