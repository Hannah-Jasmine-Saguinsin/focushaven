import { useState } from "react";
import { useNotesStore } from "../stores/notesStore";
import "./Notes.css";

export default function Notes() {
  const {
    notes,
    addNote,
    updateNote,
    deleteNote,
    togglePin,
  } = useNotesStore();

  const [selectedId, setSelectedId] =
    useState<string | null>(null);

  const [search, setSearch] = useState("");

  const selectedNote =
    notes.find((note) => note.id === selectedId) ??
    notes[0];

  const filteredNotes = notes
    .filter((note) =>
      `${note.title} ${note.content}`
        .toLowerCase()
        .includes(search.toLowerCase())
    )
    .sort(
      (a, b) =>
        Number(b.pinned) - Number(a.pinned) ||
        new Date(b.updatedAt).getTime() -
          new Date(a.updatedAt).getTime()
    );

  function createNote() {
    const id = addNote();
    setSearch("");
    setSelectedId(id);
  }

  function removeNote(id: string) {
    if (!window.confirm("Delete this note?")) return;

    deleteNote(id);

    if (selectedId === id) {
      setSelectedId(null);
    }
  }

  const wordCount = selectedNote?.content.trim()
    ? selectedNote.content.trim().split(/\s+/).length
    : 0;

  return (
    <section className="notes-page fh-page fh-scroll" tabIndex={0} aria-labelledby="notes-title">
      <header className="notes-header">
        <div>
          <span className="notes-eyebrow fh-eyebrow">
            PERSONAL WORKSPACE
          </span>

          <h1 id="notes-title" className="fh-page-title">Your thoughts.</h1>
          <p>A little space for every idea.</p>
        </div>

        <button
          className="notes-primary"
          onClick={createNote}
        >
          + New note
        </button>
      </header>

      <div className="notes-workspace">
        <aside className="notes-sidebar">
          <input
            className="notes-search"
            placeholder="Find a note..."
            aria-label="Search notes"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />

          <div className="notes-list" role="region" aria-label="Notes list" tabIndex={0}>
            {filteredNotes.map((note) => (
              <button
                key={note.id}
                className={`note-item ${
                  selectedNote?.id === note.id
                    ? "selected"
                    : ""
                }`}
                onClick={() => setSelectedId(note.id)}
              >
                <div className="note-item-title">
                  {note.title || "Untitled note"}

                  {note.pinned && (
                    <span className="note-pinned">
                      Pinned
                    </span>
                  )}
                </div>

                <span className="note-preview">
                  {note.content || "Empty note"}
                </span>

                <small>
                  {new Date(
                    note.updatedAt
                  ).toLocaleDateString()}
                </small>
              </button>
            ))}

            {filteredNotes.length === 0 && (
              <p className="notes-empty-list">
                {search
                  ? "No matching notes."
                  : "Your notes will appear here."}
              </p>
            )}
          </div>
        </aside>

        <main className="note-editor">
          {selectedNote ? (
            <>
              <div className="note-editor-toolbar">
                <span>NOTEBOOK</span>

                <div>
                  <button
                    onClick={() =>
                      togglePin(selectedNote.id)
                    }
                  >
                    {selectedNote.pinned
                      ? "Unpin"
                      : "Pin"}
                  </button>

                  <button
                    className="note-delete"
                    onClick={() =>
                      removeNote(selectedNote.id)
                    }
                  >
                    Delete
                  </button>
                </div>
              </div>

              <input
                className="note-title-input"
                aria-label="Note title"
                placeholder="Untitled note"
                value={selectedNote.title}
                onChange={(event) =>
                  updateNote(selectedNote.id, {
                    title: event.target.value,
                  })
                }
              />

              <textarea
                className="note-content"
                aria-label="Note content"
                placeholder="Let your thoughts flow..."
                value={selectedNote.content}
                onChange={(event) =>
                  updateNote(selectedNote.id, {
                    content: event.target.value,
                  })
                }
              />

              <footer className="note-footer">
                <span>{wordCount} words</span>
                <span>Stored locally</span>
              </footer>
            </>
          ) : (
            <div className="note-empty-state">
              <h2 className="fh-section-title">A blank page awaits.</h2>

              <p>
                Capture an idea, a reminder,
                or something worth remembering.
              </p>

              <button
                className="notes-primary"
                onClick={createNote}
              >
                Create your first note
              </button>
            </div>
          )}
        </main>
      </div>
    </section>
  );
}
