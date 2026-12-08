import { create } from "zustand";
import { persist } from "zustand/middleware";
import { localPersistence } from "./localPersistence";
import { useTasksStore } from "./tasksStore";
import { usePreferencesStore } from "./preferencesStore";

export const durationLimits = { min: 1, max: 120 };
export const cycleLimits = { min: 1, max: 12 };

export type TimerMode =
  | "focus"
  | "shortBreak"
  | "longBreak";

interface Session {
  id: string;
  mode: TimerMode;
  duration: number;
  completedAt: string;
  taskId?: string;
  taskTitle?: string;
}

interface SessionSnapshot {
  id: string;
  duration: number;
  taskTitle?: string;
}

interface TimerState {
  mode: TimerMode;
  durations: Record<TimerMode, number>;
  cycleLength: number;
  remaining: number;
  running: boolean;
  endTime: number | null;
  // Undefined is a fresh timer. Null is a session started without a task.
  sessionTaskId: string | null | undefined;
  sessionSnapshot: SessionSnapshot | null;
  sessions: Session[];
  unlockedMilestones: string[];

  start: () => void;
  pause: () => void;
  reset: () => void;
  tick: () => void;
  unlockMilestones: (ids: string[]) => void;
  setMode: (mode: TimerMode) => void;
  setCycleLength: (length: number) => void;
  setDuration: (
    mode: TimerMode,
    minutes: number
  ) => void;
}

export function hasStartedSession(state: TimerState) {
  return state.running || state.sessionSnapshot !== null ||
    state.sessionTaskId !== undefined ||
    (state.remaining > 0 && state.remaining < state.durations[state.mode] * 60);
}

function beginSession(state: TimerState, mode: TimerMode, remaining: number) {
  const { activeTaskId, tasks } = useTasksStore.getState();
  const activeTask = mode === "focus" && state.sessionTaskId === undefined
    ? tasks.find((task) => task.id === activeTaskId)
    : undefined;

  return {
    running: true,
    sessionTaskId: state.sessionTaskId === undefined ? activeTask?.id ?? null : state.sessionTaskId,
    sessionSnapshot: state.sessionSnapshot ?? {
      id: crypto.randomUUID(),
      duration: state.durations[mode],
      taskTitle: activeTask?.title,
    },
    endTime: Date.now() + remaining * 1000,
  };
}

function nextBreak(sessions: Session[], cycleLength: number): TimerMode {
  let focusCount = 0;
  for (let index = sessions.length - 1; index >= 0; index--) {
    const { mode } = sessions[index];
    if (mode === "longBreak") break;
    if (mode === "focus") focusCount++;
  }
  return focusCount % cycleLength === 0 ? "longBreak" : "shortBreak";
}

export const useTimerStore = create<TimerState>()(
  persist(
    (set, get) => ({
      mode: "focus",

      durations: {
        focus: 25,
        shortBreak: 5,
        longBreak: 15,
      },
      cycleLength: 4,

      remaining: 25 * 60,
      running: false,
      endTime: null,
      sessionTaskId: undefined,
      sessionSnapshot: null,
      sessions: [],
      unlockedMilestones: [],

      unlockMilestones: (ids) =>
        set((state) => {
          const unlockedMilestones = [...new Set([...state.unlockedMilestones, ...ids])];
          return unlockedMilestones.length === state.unlockedMilestones.length
            ? state
            : { unlockedMilestones };
        }),

      start: () => {
        const state = get();

        if (state.running || state.remaining <= 0) return;

        set(beginSession(state, state.mode, state.remaining));
      },

      pause: () => {
        const endTime = get().endTime;
        get().tick();

        if (!get().running || get().endTime !== endTime) return;
        set({
          running: false,
          endTime: null,
        });
      },

      setCycleLength: (length) => {
        if (Number.isInteger(length) && length >= cycleLimits.min && length <= cycleLimits.max) {
          set({ cycleLength: length });
        }
      },

      reset: () => {
        const { mode, durations } = get();

        set({
          remaining: durations[mode] * 60,
          running: false,
          endTime: null,
          sessionTaskId: undefined,
          sessionSnapshot: null,
        });
      },

      setMode: (mode) => {
        set({
          mode,
          remaining: get().durations[mode] * 60,
          running: false,
          endTime: null,
          sessionTaskId: undefined,
          sessionSnapshot: null,
        });
      },

      setDuration: (mode, minutes) => {
        if (!Number.isFinite(minutes)) return;

        const value = Math.min(
          durationLimits.max,
          Math.max(durationLimits.min, Math.round(minutes))
        );

        const state = get();

        set({
          durations: {
            ...state.durations,
            [mode]: value,
          },

          ...(state.mode === mode && !hasStartedSession(state)
            ? { remaining: value * 60 }
            : {}),
        });
      },

      tick: () => {
        const state = get();

        if (!state.running || state.endTime === null) {
          return;
        }

        const remaining = Math.max(
          0,
          Math.ceil(
            (state.endTime - Date.now()) / 1000
          )
        );

        if (remaining === 0) {
          const session: Session = {
            id: state.sessionSnapshot?.id ?? `legacy-${state.mode}-${state.endTime}`,
            mode: state.mode,
            duration: state.sessionSnapshot?.duration ?? state.durations[state.mode],
            completedAt: new Date(
              state.endTime
            ).toISOString(),
            ...(state.mode === "focus" && state.sessionTaskId
              ? { taskId: state.sessionTaskId, taskTitle: state.sessionSnapshot?.taskTitle }
              : {}),
          };

          const sessions = state.sessions.some(({ id }) => id === session.id)
            ? state.sessions
            : [...state.sessions, session];
          const { autoBreak, autoFocus } = usePreferencesStore.getState();
          const mode = state.mode === "focus" ? nextBreak(sessions, state.cycleLength) : "focus";
          const ready: TimerState = {
            ...state,
            mode,
            remaining: state.durations[mode] * 60,
            running: false,
            endTime: null,
            sessionTaskId: undefined,
            sessionSnapshot: null,
            sessions,
          };
          const autoStart = sessions !== state.sessions && (state.mode === "focus" ? autoBreak : autoFocus);
          set(autoStart ? { ...ready, ...beginSession(ready, mode, ready.remaining) } : ready);

          return;
        }

        if (remaining !== state.remaining) {
          set({ remaining });
        }
      },
    }),

    {
      name: "focushaven-timer",
      storage: localPersistence("timer"),
      merge: (persisted, current) => {
        const saved = persisted as Partial<TimerState> | undefined;
        const seen = new Set<string>();
        const sessions = (saved?.sessions ?? current.sessions).filter(({ id }) => {
          if (!id) return true;
          if (seen.has(id)) return false;
          seen.add(id);
          return true;
        });

        const hydrated = {
          ...current,
          ...saved,
          durations: { ...current.durations, ...saved?.durations },
          sessions,
          unlockedMilestones: [...new Set([
            ...current.unlockedMilestones,
            ...(saved?.unlockedMilestones ?? []),
          ])],
        };
        if (!hydrated.sessionSnapshot && hasStartedSession(hydrated)) {
          const task = useTasksStore.getState().tasks.find(({ id }) => id === hydrated.sessionTaskId);
          hydrated.sessionSnapshot = {
            id: hydrated.endTime === null
              ? crypto.randomUUID()
              : `legacy-${hydrated.mode}-${hydrated.endTime}`,
            duration: hydrated.durations[hydrated.mode],
            taskTitle: task?.title,
          };
          hydrated.sessionTaskId ??= null;
        }
        return hydrated;
      },
    }
  )
);
