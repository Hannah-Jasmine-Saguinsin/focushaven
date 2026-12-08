import { createJSONStorage } from "zustand/middleware";

type RecordValue = Record<string, unknown>;
type Check = (value: unknown) => boolean;

const protectedKeys = new Set<string>();
const issues = new Set<string>();
const listeners = new Set<() => void>();
let recovering = false;

export const storageHasIssues = () => issues.size > 0;
export function subscribeToStorageIssues(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function report(key: string, failed: boolean) {
  const hadIssues = storageHasIssues();
  if (failed) issues.add(key);
  else issues.delete(key);
  if (hadIssues !== storageHasIssues()) listeners.forEach((listener) => listener());
}

export function withStorageRecovery(write: () => void) {
  const previous = recovering;
  recovering = true;
  try { write(); }
  finally { recovering = previous; }
}

export function protectStorageEntry(key: string) {
  protectedKeys.add(key);
}

function record(value: unknown): value is RecordValue {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

const string = (value: unknown) => typeof value === "string";
const boolean = (value: unknown) => typeof value === "boolean";
const nullable = (check: Check): Check => (value) => value === null || check(value);
const numeric = (min: number, max: number, integer = false): Check => (value) =>
  typeof value === "number" && value >= min && value <= max && (!integer || Number.isSafeInteger(value));
const choices = (...values: string[]): Check => (value) => typeof value === "string" && values.includes(value);
const timestamp: Check = (value) => typeof value === "string" && Number.isFinite(Date.parse(value));
const color: Check = (value) => typeof value === "string" && /^#[\da-f]{6}$/i.test(value);
const array = (check: Check): Check => (value) => Array.isArray(value) && value.every(check);
const shape = (required: Record<string, Check>, optional: Record<string, Check> = {}): Check => (value) =>
  record(value) &&
  Object.entries(required).every(([key, check]) => check(value[key])) &&
  Object.entries(optional).every(([key, check]) => !Object.hasOwn(value, key) || check(value[key]));

const duration = numeric(1, 120, true);
const mode = choices("focus", "shortBreak", "longBreak");
const volume = numeric(0, 1);
const checks = {
  notes: shape({ notes: array(shape({
    id: string, title: string, content: string, pinned: boolean, updatedAt: timestamp, createdAt: timestamp,
  })) }),
  tasks: shape({ tasks: array(shape({
    id: string, title: string, priority: choices("Low", "Medium", "High"),
    estimatedPomodoros: numeric(1, Number.MAX_SAFE_INTEGER, true), completedAt: nullable(timestamp),
  })) }, { activeTaskId: nullable(string) }),
  audio: shape({}, {
    volumes: shape({ rain: volume, fireplace: volume, ocean: volume, brownNoise: volume }),
    masterVolume: volume, muted: boolean,
  }),
  room: shape({}, {
    wallColor: color, floorColor: color, furnitureColor: color, chairColor: color, lampOn: boolean,
  }),
  studio: shape({}, {
    room: shape({
      wood: color, wall: color, floor: color, chair: choices("Classic", "Caramel", "Sage"),
      lighting: choices("Daylight", "Evening", "Night"),
      decor: shape({ lamp: boolean, plant: boolean, books: boolean, mug: boolean }),
    }, { chairColorOverride: color }),
    lampOn: boolean,
  }),
  preferences: shape({}, {
    autoBreak: boolean, autoFocus: boolean, completionSound: boolean, notifications: boolean,
    quality: choices("Low", "Balanced", "High"), shadows: boolean, reducedMotion: boolean,
  }),
  timer: shape({}, {
    mode, durations: shape({}, { focus: duration, shortBreak: duration, longBreak: duration }),
    cycleLength: numeric(1, 12, true), remaining: numeric(0, Number.MAX_SAFE_INTEGER, true),
    running: boolean, endTime: nullable(numeric(0, 8.64e15, true)), sessionTaskId: nullable(string),
    sessionSnapshot: nullable(shape({ id: string, duration }, { taskTitle: string })),
    sessions: array(shape({ mode, duration, completedAt: timestamp }, { id: string, taskId: string, taskTitle: string })),
    unlockedMilestones: array(string),
  }),
};

export function localPersistence<State>(store: keyof typeof checks, version = 0) {
  function getItem(key: string) {
    try {
      const item = window.localStorage.getItem(key);
      if (item !== null) {
        const parsed: unknown = JSON.parse(item);
        if (!record(parsed) || (parsed.version ?? 0) !== version || !checks[store](parsed.state)) {
          throw Error("Invalid local storage");
        }
      }
      protectedKeys.delete(key);
      report(key, false);
      return item;
    } catch {
      protectedKeys.add(key);
      report(key, true);
      return null;
    }
  }

  return createJSONStorage<State>(() => ({
    getItem,
    setItem(key, value) {
      if (!recovering && protectedKeys.has(key)) {
        getItem(key);
        if (protectedKeys.has(key)) return;
      }
      try {
        window.localStorage.setItem(key, value);
        protectedKeys.delete(key);
        report(key, false);
      } catch {
        report(key, true);
      }
    },
    removeItem(key) {
      try {
        window.localStorage.removeItem(key);
        protectedKeys.delete(key);
        report(key, false);
      } catch {
        report(key, true);
      }
    },
  }));
}
