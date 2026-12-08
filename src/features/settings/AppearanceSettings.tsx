import { atmospheres, themes, defaultAppearance, type Appearance } from "../../lib/appearance";

const atmosphereLabels = {
  daylight: "Daylight",
  golden: "Golden hour",
  twilight: "Twilight",
  midnight: "Midnight",
  rainy: "Rainy day",
};

const atmosphereKeys = Object.keys(atmospheres) as Appearance["atmosphere"][];
const themeKeys = Object.keys(themes) as Appearance["theme"][];

export default function AppearanceSettings({ value, onChange }: {
  value: Appearance;
  onChange: (value: Appearance) => void;
}) {
  return (
    <div className="fh-appearance">
      <fieldset>
        <legend>Atmosphere</legend>
        <div className="fh-atmospheres">
          {atmosphereKeys.map((atmosphere) => (
            <button key={atmosphere} type="button" className="fh-choice" aria-pressed={value.atmosphere === atmosphere}
              onClick={() => onChange({ ...value, atmosphere })}>
              <span className="fh-atmosphere-sample" style={{ background: atmospheres[atmosphere] }} aria-hidden="true" />
              {atmosphereLabels[atmosphere]}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Theme color</legend>
        <div className="fh-themes">
          {themeKeys.map((theme) => (
            <button key={theme} type="button" className="fh-choice" aria-pressed={value.theme === theme && !value.customAccent}
              onClick={() => onChange({ ...value, theme, customAccent: null })}>
              <span className="fh-swatch" style={{ background: themes[theme][0] }} aria-hidden="true" />
              {theme}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="fh-appearance-footer">
        <label>
          Custom accent
          <input type="color" value={value.customAccent ?? themes[value.theme][0]}
            onChange={(event) => onChange({ ...value, customAccent: event.currentTarget.value })} />
        </label>
        <button type="button" className="fh-settings-button" onClick={() => onChange(defaultAppearance)}>
          Restore default
        </button>
      </div>
    </div>
  );
}
