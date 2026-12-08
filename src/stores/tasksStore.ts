import { create } from "zustand";
import { persist } from "zustand/middleware";
import { localPersistence } from "./localPersistence";

export const taskPriorities = ["Low", "Medium", "High"] as const;

export interface TaskDetails {
  title: string;
  priority: (typeof taskPriorities)[number];
  estimatedPomodoros: number;
}

export interface Task extends TaskDetails {
  id: string;
  completedAt: string | null;
}

interface TasksState {
  tasks: Task[];
  activeTaskId: string | null;
  addTask: (details: TaskDetails) => void;
  updateTask: (id: string, details: TaskDetails) => void;
  deleteTask: (id: string) => void;
  toggleCompletion: (id: string) => void;
  setActiveTask: (id: string | null) => void;
}

export const useTasksStore = create<TasksState>()(
  persist(
    (set) => ({
      tasks: [],
      activeTaskId: null,

      addTask: (details) =>
        set((state) => ({
          tasks: [
            { ...details, id: crypto.randomUUID(), completedAt: null },
            ...state.tasks,
          ],
        })),

      updateTask: (id, details) =>
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === id ? { ...task, ...details } : task
          ),
        })),

      deleteTask: (id) =>
        set((state) => ({
          tasks: state.tasks.filter((task) => task.id !== id),
          activeTaskId: state.activeTaskId === id ? null : state.activeTaskId,
        })),

      toggleCompletion: (id) =>
        set((state) => {
          const task = state.tasks.find((task) => task.id === id);
          if (!task) return state;

          const completedAt = task.completedAt ? null : new Date().toISOString();

          return {
            tasks: state.tasks.map((item) =>
              item.id === id ? { ...item, completedAt } : item
            ),
            activeTaskId: state.activeTaskId === id ? null : state.activeTaskId,
          };
        }),

      setActiveTask: (id) =>
        set((state) => {
          if (id === null) return { activeTaskId: null };
          return state.tasks.some((task) => task.id === id && !task.completedAt)
            ? { activeTaskId: id }
            : state;
        }),
    }),
    { name: "focushaven-tasks", storage: localPersistence("tasks") }
  )
);
