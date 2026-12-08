import { audioEngine } from "../../audio/audioEngine";
import { soundTypes, useAudioStore } from "../../stores/audioStore";
import { useNotesStore } from "../../stores/notesStore";
import { defaultPreferences, qualityDpr, usePreferencesStore } from "../../stores/preferencesStore";
import { atmospheres, defaultAppearance, themes } from "../../lib/appearance";
import { useRoomStore } from "../../stores/roomStore";
import { protectStorageEntry, withStorageRecovery } from "../../stores/localPersistence";
import { taskPriorities, useTasksStore } from "../../stores/tasksStore";
import { cycleLimits, durationLimits, hasStartedSession, useTimerStore } from "../../stores/timerStore";
import { chairColors, DEFAULT_CLOCK, defaultRoom, lightingProfiles, useStudioStore } from "../../stores/useStudioStore";

type RecordValue = Record<string, unknown>;
type Check = (value: unknown) => boolean;

function isRecord(value: unknown): value is RecordValue {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function matches(value: unknown, fields: Record<string, Check>) {
  return isRecord(value) &&
    Object.keys(value).every((key) => Object.hasOwn(fields, key)) &&
    Object.entries(fields).every(([key, check]) => check(value[key]));
}

function allFields(value: unknown, keys: readonly string[], check: Check) {
  return matches(value, Object.fromEntries(keys.map((key) => [key, check])));
}

const isBoolean = (value: unknown) => typeof value === "boolean";
const isString = (value: unknown) => typeof value === "string";
const nonEmpty = (value: unknown) => typeof value === "string" && value.trim().length > 0;
const id = (value: unknown) => typeof value === "string" &&
  /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(value);
const sessionId = (value: unknown) => id(value) ||
  (typeof value === "string" && /^legacy-(focus|shortBreak|longBreak)-\d+$/.test(value));
const color = (value: unknown) => typeof value === "string" && /^#[\da-f]{6}$/i.test(value);
const timestamp = (value: unknown) => {
  if (typeof value !== "string") return false;
  const time = Date.parse(value);
  return Number.isFinite(time) && new Date(time).toISOString() === value;
};
const oneOf = (options: readonly string[]): Check => (value) =>
  typeof value === "string" && options.includes(value);
const integer = ({ min, max }: { min: number; max: number }): Check => (value) =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= min && value <= max;
const optional = (check: Check): Check => (value) => value === undefined || check(value);
const nullable = (check: Check): Check => (value) => value === null || check(value);
const volume = (value: unknown) => typeof value === "number" && value >= 0 && value <= 1;

function uniqueList(value: unknown, check: Check, key: (item: unknown) => unknown) {
  return Array.isArray(value) && value.every(check) && new Set(value.map(key)).size === value.length;
}

function rows(value: unknown, check: (item: unknown) => item is RecordValue): value is RecordValue[] {
  return uniqueList(value, check, (item) => isRecord(item) ? item.id : undefined);
}

const note = (value: unknown): value is RecordValue => matches(value, {
  id, title: isString, content: isString, pinned: isBoolean, createdAt: timestamp, updatedAt: timestamp,
});
const task = (value: unknown): value is RecordValue => matches(value, {
  id, title: nonEmpty, priority: oneOf(taskPriorities),
  estimatedPomodoros: integer({ min: 1, max: Number.MAX_SAFE_INTEGER }),
  completedAt: nullable(timestamp),
});
const modes = Object.keys(useTimerStore.getInitialState().durations);
const duration = integer(durationLimits);
const session = (value: unknown): value is RecordValue => matches(value, {
  id: sessionId, mode: oneOf(modes), duration, completedAt: timestamp,
  taskId: optional(id), taskTitle: optional(nonEmpty),
}) && isRecord(value) && (
  value.mode === "focus"
    ? value.taskTitle === undefined || value.taskId !== undefined
    : value.taskId === undefined && value.taskTitle === undefined
);
const milestone = oneOf(["first", "root", "full", "steady", "golden", "flourish"]);

type Adapter = {
  key: string;
  read: () => unknown;
  validate: (value: unknown) => boolean;
  plan: (value: unknown, storage: Storage, operation: Operation) => Change;
  reset: (keepContent: boolean) => unknown;
};

type Change = { apply: () => void; rollback: () => void };
type Operation = "import" | "preferences" | "delete";

type PersistedStore<State> = {
  getState: () => State;
  getInitialState: () => State;
  setState: (patch: Partial<State>) => void;
  persist: {
    getOptions: () => { partialize?: (state: State) => unknown; version?: number };
  };
};

function adapter<State, Saved extends Partial<State>>(
  key: string,
  store: PersistedStore<State>,
  select: (state: State) => Saved,
  check: Check,
  reset = (_keepContent: boolean): Saved => select(store.getInitialState()),
  patch = (value: Saved, _operation: Operation): Partial<State> => value,
): Adapter {
  function validate(value: unknown): value is Saved {
    return check(value);
  }

  return {
    key,
    read: () => select(store.getState()),
    validate,
    reset,
    plan(value, storage, operation) {
      if (!validate(value)) throw Error("Backup contains invalid data.");
      const previous = store.getState();
      const original = storage.getItem(key);
      const options = store.persist?.getOptions();
      if (!options) throw Error("Local storage is unavailable.");
      return {
        apply() {
          withStorageRecovery(() => store.setState(patch(value, operation)));
          const state = store.getState();
          const expected = JSON.stringify({
            state: options.partialize ? options.partialize(state) : state,
            version: options.version,
          });
          if (storage.getItem(key) !== expected) throw Error("Could not save local data.");
          if (operation === "delete") {
            storage.removeItem(key);
            if (storage.getItem(key) !== null) throw Error("Could not delete local data.");
          }
        },
        rollback() {
          // Zustand updates memory before attempting its storage write.
          try { store.setState(previous); } catch { /* Restore the raw entry below. */ }
          if (storage.getItem(key) !== original) {
            if (original === null) storage.removeItem(key);
            else storage.setItem(key, original);
          }
          if (storage.getItem(key) !== original) throw Error("Could not restore local data.");
          protectStorageEntry(key);
        },
      };
    },
  };
}

const notes = adapter("focushaven-notes", useNotesStore, ({ notes }) => ({ notes }),
  (value) => matches(value, { notes: (items) => rows(items, note) }));
const tasks = adapter("focushaven-tasks", useTasksStore, ({ tasks, activeTaskId }) => ({ tasks, activeTaskId }),
  (value) => isRecord(value) && rows(value.tasks, task) && matches(value, {
    tasks: Array.isArray, activeTaskId: nullable(id),
  }) && (
    value.activeTaskId === null ||
    value.tasks.some((item) => item.id === value.activeTaskId && item.completedAt === null)
  ));
const timer = adapter("focushaven-timer", useTimerStore,
  ({ durations, cycleLength, sessions, unlockedMilestones }) => ({
    durations, cycleLength, sessions, unlockedMilestones,
  }),
  (value) => matches(value, {
    durations: (value) => allFields(value, modes, duration),
    cycleLength: integer(cycleLimits),
    sessions: (items) => rows(items, session),
    unlockedMilestones: (items) => uniqueList(items, milestone, (item) => item),
  }),
  (keepContent) => {
    const initial = useTimerStore.getInitialState();
    const { sessions, unlockedMilestones } = keepContent ? useTimerStore.getState() : initial;
    return { durations: initial.durations, cycleLength: initial.cycleLength, sessions, unlockedMilestones };
  },
  (saved) => ({
    ...saved, mode: "focus" as const, remaining: saved.durations.focus * 60,
    running: false, endTime: null, sessionTaskId: undefined, sessionSnapshot: null,
  }));
const audio = adapter("focushaven-audio", useAudioStore,
  ({ volumes, masterVolume, muted }) => ({ volumes, masterVolume, muted }),
  (value) => matches(value, {
    volumes: (value) => allFields(value, soundTypes, volume),
    masterVolume: volume, muted: isBoolean,
  }),
  undefined,
  (saved, operation) => operation === "preferences" ? saved : { ...saved, enabled: false, playbackError: null });
const studio = adapter("focushaven-studio-v1", useStudioStore, ({ room, clock, lampOn }) => ({ room, clock, lampOn }),
  (value) => matches(value, {
    room: (value) => matches(value, {
      wood: color, wall: color, floor: color, chair: oneOf(Object.keys(chairColors)),
      chairColorOverride: optional(color), lighting: oneOf(Object.keys(lightingProfiles)),
      decor: (value) => allFields(value, Object.keys(defaultRoom.decor), isBoolean),
    }),
    clock: (value) => allFields(value, Object.keys(DEFAULT_CLOCK), color),
    lampOn: isBoolean,
  }),
  () => ({ room: defaultRoom, clock: DEFAULT_CLOCK, lampOn: true }));
// A pre-Studio store can still seed appearance on a future reload.
const legacyRoom = adapter("focushaven-room", useRoomStore,
  ({ wallColor, floorColor, chairColor, furnitureColor, lampOn }) => ({
    wallColor, floorColor, chairColor, furnitureColor, lampOn,
  }),
  (value) => matches(value, {
    wallColor: color, floorColor: color, chairColor: color, furnitureColor: color, lampOn: isBoolean,
  }));
const preferences = adapter("focushaven-preferences", usePreferencesStore,
  ({ autoBreak, autoFocus, completionSound, notifications, quality, shadows, reducedMotion, appearance }) => ({
    autoBreak, autoFocus, completionSound, notifications, quality, shadows, reducedMotion, appearance,
  }),
  (value) => matches(value, {
    autoBreak: isBoolean, autoFocus: isBoolean, completionSound: isBoolean,
    notifications: isBoolean, quality: oneOf(Object.keys(qualityDpr)), shadows: isBoolean,
    reducedMotion: isBoolean,
    appearance: (value) => matches(value, {
      atmosphere: oneOf(Object.keys(atmospheres)),
      theme: oneOf(Object.keys(themes)),
      customAccent: nullable(color),
    }),
  }),
  () => defaultPreferences);

const preferenceAdapters = [timer, audio, studio, legacyRoom, preferences];
const adapters = [notes, tasks, ...preferenceAdapters];

function assertIdle() {
  if (hasStartedSession(useTimerStore.getState())) {
    throw Error("Finish or reset the timer before changing saved data.");
  }
}

function writableStorage() {
  try {
    const storage = window.localStorage;
    const probe = "focushaven-storage-probe";
    const previous = storage.getItem(probe);
    storage.setItem(probe, previous ?? "");
    if (previous === null) storage.removeItem(probe);
    return storage;
  } catch {
    throw Error("Local storage is unavailable or full.");
  }
}

function applyChanges(selected: Adapter[], data: RecordValue, operation: Operation) {
  assertIdle();
  const storage = writableStorage();
  const changes = selected.map((entry) => entry.plan(data[entry.key], storage, operation));
  const applied: Change[] = [];
  try {
    for (const change of changes) {
      applied.push(change);
      change.apply();
    }
  } catch {
    let restored = true;
    for (const change of applied.reverse()) {
      try { change.rollback(); } catch { restored = false; }
    }
    throw Error(restored ? "Could not save changes. Previous data was restored."
      : "Could not save changes or fully restore the previous local storage entries.");
  }
  if (operation !== "preferences") audioEngine.lock();
}

export function exportBackup() {
  const data = Object.fromEntries(adapters.map((entry) => [entry.key, entry.read()]));
  const backup = { format: "focushaven", version: 2, exportedAt: new Date().toISOString(), data };
  const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "focushaven-backup.json";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function importBackup(file: File) {
  assertIdle();
  if (file.size > 10 * 1024 * 1024) throw Error("Backup exceeds 10 MB.");

  let backup: unknown;
  try { backup = JSON.parse(await file.text()); }
  catch { throw Error("Could not read a valid JSON backup."); }
  if (!isRecord(backup) || backup.format !== "focushaven" || (backup.version !== 1 && backup.version !== 2)) {
    throw Error("Unsupported backup format.");
  }
  if (!matches(backup, {
    format: oneOf(["focushaven"]), version: (value) => value === 1 || value === 2,
    exportedAt: timestamp, data: isRecord,
  }) || !isRecord(backup.data)) {
    throw Error("Backup contains invalid or missing data.");
  }
  const data = backup.data;
  const savedPreferences = data[preferences.key];
  if (backup.version === 1 && isRecord(savedPreferences) && !Object.hasOwn(savedPreferences, "appearance")) {
    data[preferences.key] = { ...savedPreferences, appearance: defaultAppearance };
  }
  if (!matches(data, Object.fromEntries(adapters.map(({ key, validate }) => [key, validate])))) {
    throw Error("Backup contains invalid or missing data.");
  }
  applyChanges(adapters, data, "import");
}

export function resetData(keepContent: boolean) {
  const selected = keepContent ? preferenceAdapters : adapters;
  const data = Object.fromEntries(selected.map((entry) => [entry.key, entry.reset(keepContent)]));
  applyChanges(selected, data, keepContent ? "preferences" : "delete");
}
