import { useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { qualityDpr, type Preferences, type Quality } from "../../stores/preferencesStore";
import { cycleLimits, durationLimits, type TimerMode } from "../../stores/timerStore";
import { exportBackup, importBackup, resetData } from "./backup";
import AppearanceSettings from "./AppearanceSettings";
import "./settings.css";

const sections = ["Timer", "Sound & alerts", "Display", "Appearance", "Data", "About"] as const;
const qualityLevels = Object.keys(qualityDpr) as Quality[];
const timerFields = [
  { key: "focus", label: "Focus duration", unit: "min", ...durationLimits },
  { key: "shortBreak", label: "Short break", unit: "min", ...durationLimits },
  { key: "longBreak", label: "Long break", unit: "min", ...durationLimits },
  { key: "cycleLength", label: "Sessions before long break", unit: "sessions", ...cycleLimits },
] as const;

type Section = (typeof sections)[number];
type TimerConfig = Record<TimerMode | "cycleLength", number>;
type Confirmation =
  | { kind: "import"; file: File }
  | { kind: "preferences" }
  | { kind: "delete" };
type ToggleKey = Exclude<keyof Preferences, "quality" | "appearance">;

type Props = {
  timer: TimerConfig;
  setTimer: (key: keyof TimerConfig, value: number) => void;
  preferences: Preferences;
  setPreference: <K extends keyof Preferences>(key: K, value: Preferences[K]) => void;
  permission: NotificationPermission | "unsupported";
  requestNotifications: () => Promise<string>;
  volume: number;
  setVolume: (value: number) => void;
  repoUrl?: string;
};

function Row({ label, detail, children }: { label: string; detail?: string; children?: ReactNode }) {
  return (
    <div className="fh-setting-row">
      <div>
        <strong>{label}</strong>
        {detail && <small>{detail}</small>}
      </div>
      {children && <div className="fh-setting-control">{children}</div>}
    </div>
  );
}

function NumberField({ label, value, min, max, onChange }: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const cancelled = useRef(false);
  return (
    <input
      className="fh-number"
      aria-label={label}
      title={`Enter a whole number from ${min} to ${max}`}
      type="text"
      inputMode="numeric"
      value={draft ?? value}
      onChange={(event) => setDraft(event.currentTarget.value)}
      onBlur={() => {
        if (!cancelled.current && draft !== null && /^\d+$/.test(draft)) {
          const number = Number(draft);
          if (Number.isSafeInteger(number) && number >= min && number <= max) onChange(number);
        }
        cancelled.current = false;
        setDraft(null);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") cancelled.current = true;
        if (event.key === "Escape" || event.key === "Enter") event.currentTarget.blur();
      }}
    />
  );
}

const confirmationTitles = {
  import: "Replace local data?",
  preferences: "Reset preferences?",
  delete: "Delete all local data?",
};

export default function SettingsView(p: Props) {
  const [section, setSection] = useState<Section>("Timer");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const importButton = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);

  function openConfirmation(action: Confirmation, button: HTMLButtonElement | null) {
    trigger.current = button;
    setConfirmation(action);
    setStatus("");
    dialog.current?.showModal();
  }

  function closeConfirmation() {
    dialog.current?.close();
    setConfirmation(null);
  }

  async function run(action: () => string | Promise<string>, close = false) {
    setBusy(true);
    setStatus("");
    try {
      setStatus(await action());
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Unable to complete the action.");
    } finally {
      setBusy(false);
      if (close) closeConfirmation();
    }
  }

  async function confirmChange() {
    if (!confirmation) return;
    if (confirmation.kind === "import") {
      await run(async () => {
        await importBackup(confirmation.file);
        return "Backup imported.";
      }, true);
    } else {
      await run(() => {
        resetData(confirmation.kind === "preferences");
        return confirmation.kind === "preferences" ? "Preferences reset." : "Local data deleted.";
      }, true);
    }
  }

  function toggle(key: ToggleKey, label: string) {
    const checked = p.preferences[key];
    return (
      <button
        type="button"
        className="fh-switch"
        role="switch"
        aria-label={label}
        aria-checked={checked}
        onClick={() => p.setPreference(key, !checked)}
      >
        <span />
      </button>
    );
  }

  return (
    <section className="fh-settings fh-page fh-scroll" tabIndex={0} aria-labelledby="fh-settings-title">
      <header className="fh-settings-header">
        <h1 id="fh-settings-title" className="fh-page-title">Settings</h1>
      </header>
      <div className="fh-settings-panel">
        <nav aria-label="Settings sections" className="fh-settings-nav">
          {sections.map((name) => (
            <button
              key={name}
              type="button"
              aria-current={name === section ? "true" : undefined}
              disabled={busy}
              onClick={() => { setSection(name); setStatus(""); }}
            >
              {name}
            </button>
          ))}
        </nav>
        <div className="fh-settings-content" aria-labelledby="fh-settings-section" role="region">
          <h2 id="fh-settings-section" className="fh-section-title">{section}</h2>
          {section === "Timer" && <>
            {timerFields.map(({ key, label, unit, min, max }) => (
              <Row key={key} label={label}>
                <NumberField label={label} value={p.timer[key]} min={min} max={max}
                  onChange={(value) => p.setTimer(key, value)} />
                <span>{unit}</span>
              </Row>
            ))}
            <Row label="Automatic breaks">{toggle("autoBreak", "Automatic breaks")}</Row>
            <Row label="Automatic focus">{toggle("autoFocus", "Automatic focus")}</Row>
            <p className="fh-setting-note">Duration changes apply to the next session.</p>
          </>}
          {section === "Sound & alerts" && <>
            <Row label="Master volume">
              <input aria-label="Master volume" type="range" min={0} max={100}
                value={Math.round(p.volume * 100)} onChange={(event) => p.setVolume(Number(event.currentTarget.value) / 100)} />
              <span>{Math.round(p.volume * 100)}%</span>
            </Row>
            <Row label="Completion sound" detail="Enable audio in Soundscape to hear the chime.">
              {toggle("completionSound", "Completion sound")}
            </Row>
            <Row label="Browser notifications" detail={
              p.permission === "denied" ? "Blocked in browser settings."
                : p.permission === "unsupported" ? "Unavailable in this browser." : undefined
            }>
              {p.permission === "granted" && toggle("notifications", "Browser notifications")}
              {p.permission === "default" && <button type="button" className="fh-settings-button" disabled={busy}
                onClick={() => void run(p.requestNotifications)}>Enable</button>}
            </Row>
            <Row label="Ambient soundscape">
              <Link className="fh-settings-button" to="/">Open Focus</Link>
            </Row>
          </>}
          {section === "Display" && <>
            <Row label="Render quality">
              <div className="fh-quality" role="group" aria-label="Render quality">
                {qualityLevels.map((quality) => (
                  <button key={quality} type="button" aria-pressed={p.preferences.quality === quality}
                    onClick={() => p.setPreference("quality", quality)}>{quality}</button>
                ))}
              </div>
            </Row>
            <Row label="3D shadows">{toggle("shadows", "3D shadows")}</Row>
            <Row label="Reduced motion" detail="Also follows your device’s reduced motion setting.">
              {toggle("reducedMotion", "Reduced motion")}
            </Row>
            <Row label="Room appearance"><Link className="fh-settings-button" to="/studio">Open Studio</Link></Row>
            <Row label="Clock appearance"><Link className="fh-settings-button" to="/">Open Focus</Link></Row>
          </>}
          {section === "Appearance" && <AppearanceSettings value={p.preferences.appearance}
            onChange={(appearance) => p.setPreference("appearance", appearance)} />}
          {section === "Data" && <>
            <Row label="Export backup" detail="Save your notes, tasks, sessions and preferences.">
              <button type="button" className="fh-settings-button" disabled={busy} onClick={() => void run(() => {
                exportBackup();
                return "Backup exported.";
              })}>Export</button>
            </Row>
            <Row label="Import backup" detail="Replace local saved data with a backup.">
              <button type="button" className="fh-settings-button" ref={importButton} disabled={busy}
                onClick={() => fileInput.current?.click()}>Import</button>
              <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = "";
                if (file) openConfirmation({ kind: "import", file }, importButton.current);
              }} />
            </Row>
            <Row label="Reset preferences" detail="Keep notes, tasks, session history and achievements.">
              <button type="button" className="fh-settings-button" disabled={busy}
                onClick={(event) => openConfirmation({ kind: "preferences" }, event.currentTarget)}>Reset</button>
            </Row>
            <Row label="Delete all local data" detail="This cannot be undone.">
              <button type="button" className="fh-settings-button fh-danger" disabled={busy}
                onClick={(event) => openConfirmation({ kind: "delete" }, event.currentTarget)}>Delete</button>
            </Row>
          </>}
          {section === "About" && <>
            <Row label="FocusHaven" detail="A customizable 3D productivity workspace." />
            <Row label="Storage" detail="Your data is stored locally in this browser." />
            {p.repoUrl && <Row label="Source code">
              <a className="fh-settings-button" href={p.repoUrl} target="_blank" rel="noopener noreferrer">GitHub</a>
            </Row>}
          </>}
          <p role="status" className="fh-setting-note fh-settings-status">{status}</p>
        </div>
      </div>
      <dialog
        ref={dialog}
        className="fh-settings-dialog"
        aria-labelledby="fh-settings-dialog-title"
        aria-describedby="fh-settings-dialog-detail"
        onClose={() => trigger.current?.focus()}
        onCancel={(event) => {
          event.preventDefault();
          if (!busy) closeConfirmation();
        }}
      >
        <h2 id="fh-settings-dialog-title" className="fh-section-title">{confirmation && confirmationTitles[confirmation.kind]}</h2>
        <p id="fh-settings-dialog-detail">{confirmation?.kind === "preferences"
          ? "Your notes, tasks, session history and achievements will stay saved."
          : "Export a backup first if you want to keep your current data."}</p>
        <div className="fh-dialog-actions">
          <button type="button" className="fh-settings-button" disabled={busy} onClick={closeConfirmation}>Cancel</button>
          <button type="button" className="fh-settings-button fh-danger" disabled={busy}
            onClick={() => void confirmChange()}>Confirm</button>
        </div>
      </dialog>
    </section>
  );
}
