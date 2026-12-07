import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useTasksStore } from "./tasksStore";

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
  setDuration: (
    mode: TimerMode,
    minutes: number
  ) => void;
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

        const { activeTaskId, tasks } = useTasksStore.getState();
        const activeTask = state.mode === "focus" && state.sessionTaskId === undefined
          ? tasks.find((task) => task.id === activeTaskId)
          : undefined;

        set({
          running: true,
          sessionTaskId: state.sessionTaskId === undefined
            ? activeTask?.id ?? null
            : state.sessionTaskId,
          sessionSnapshot: state.sessionSnapshot ?? {
            id: crypto.randomUUID(),
            duration: state.durations[state.mode],
            taskTitle: activeTask?.title,
          },
          endTime:
            Date.now() + state.remaining * 1000,
        });
      },

      pause: () => {
        get().tick();

        set({
          running: false,
          endTime: null,
        });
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
          120,
          Math.max(1, Math.round(minutes))
        );

        const state = get();

        set({
          durations: {
            ...state.durations,
            [mode]: value,
          },

          ...(state.mode === mode
            ? {
                remaining: value * 60,
                running: false,
                endTime: null,
                sessionTaskId: undefined,
                sessionSnapshot: null,
              }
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

          set({
            remaining: 0,
            running: false,
            endTime: null,
            sessionTaskId: undefined,
            sessionSnapshot: null,
            sessions: state.sessions.some(({ id }) => id === session.id)
              ? state.sessions
              : [...state.sessions, session],
          });

          return;
        }

        if (remaining !== state.remaining) {
          set({ remaining });
        }
      },
    }),

    {
      name: "focushaven-timer",
      merge: (persisted, current) => {
        const saved = persisted as Partial<TimerState> | undefined;
        const seen = new Set<string>();
        const sessions = (saved?.sessions ?? current.sessions).filter(({ id }) => {
          if (!id) return true;
          if (seen.has(id)) return false;
          seen.add(id);
          return true;
        });

        return {
          ...current,
          ...saved,
          sessions,
          unlockedMilestones: [...new Set([
            ...current.unlockedMilestones,
            ...(saved?.unlockedMilestones ?? []),
          ])],
        };
      },
    }
  )
);
