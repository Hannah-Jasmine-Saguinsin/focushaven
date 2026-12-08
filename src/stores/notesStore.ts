import { create } from "zustand";
import { persist } from "zustand/middleware";
import { localPersistence } from "./localPersistence";

export interface Note {
  id: string;
  title: string;
  content: string;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

interface NotesState {
  notes: Note[];

  addNote: () => string;

  updateNote: (
    id: string,
    changes: Partial<Pick<Note, "title" | "content">>
  ) => void;

  deleteNote: (id: string) => void;
  togglePin: (id: string) => void;
}

export const useNotesStore = create<NotesState>()(
  persist(
    (set) => ({
      notes: [],

      addNote: () => {
        const id = crypto.randomUUID();
        const now = new Date().toISOString();

        const note: Note = {
          id,
          title: "Untitled note",
          content: "",
          pinned: false,
          createdAt: now,
          updatedAt: now,
        };

        set((state) => ({
          notes: [note, ...state.notes],
        }));

        return id;
      },

      updateNote: (id, changes) =>
        set((state) => ({
          notes: state.notes.map((note) =>
            note.id === id
              ? {
                  ...note,
                  ...changes,
                  updatedAt: new Date().toISOString(),
                }
              : note
          ),
        })),

      deleteNote: (id) =>
        set((state) => ({
          notes: state.notes.filter(
            (note) => note.id !== id
          ),
        })),

      togglePin: (id) =>
        set((state) => ({
          notes: state.notes.map((note) =>
            note.id === id
              ? { ...note, pinned: !note.pinned }
              : note
          ),
        })),
    }),

    {
      name: "focushaven-notes",
      storage: localPersistence("notes"),
    }
  )
);
