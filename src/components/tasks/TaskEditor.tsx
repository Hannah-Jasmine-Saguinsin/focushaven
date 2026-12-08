import { useEffect, useRef, type FormEvent } from "react";
import {
  taskPriorities,
  type Task,
  type TaskDetails,
} from "../../stores/tasksStore";

interface TaskEditorProps {
  task: Task | null;
  onSave: (details: TaskDetails) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export default function TaskEditor({ task, onSave, onDelete, onClose }: TaskEditorProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    dialog.current?.showModal();
    titleInput.current?.focus();
  }, []);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const title = String(fields.get("title") ?? "").trim();
    const priority = taskPriorities.find((value) => value === fields.get("priority"));
    const estimatedPomodoros = Number(fields.get("estimate"));

    if (
      !title ||
      !priority ||
      !Number.isSafeInteger(estimatedPomodoros) ||
      estimatedPomodoros < 1
    ) return;

    onSave({ title, priority, estimatedPomodoros });
    dialog.current?.close();
  }

  function remove(task: Task) {
    if (!window.confirm(`Delete “${task.title}”?`)) return;
    onDelete(task.id);
    dialog.current?.close();
  }

  return (
    <dialog ref={dialog} className="task-editor" aria-labelledby="task-editor-title" onClose={onClose}>
      <form onSubmit={save}>
        <header className="task-editor-header">
          <h2 id="task-editor-title" className="fh-section-title">{task ? "Edit task" : "New task"}</h2>
          <button
            type="button"
            className="task-editor-close"
            aria-label="Close task editor"
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
        </header>
        <label>
          Task name
          <input
            ref={titleInput}
            name="title"
            defaultValue={task?.title}
            required
            pattern={String.raw`.*\S.*`}
          />
        </label>
        <div className="task-editor-fields">
          <label>
            Priority
            <select name="priority" defaultValue={task?.priority ?? "Medium"}>
              {taskPriorities.map((priority) => (
                <option key={priority}>{priority}</option>
              ))}
            </select>
          </label>
          <label>
            Estimated Pomodoros
            <input
              name="estimate"
              type="number"
              min={1}
              max={Number.MAX_SAFE_INTEGER}
              defaultValue={task?.estimatedPomodoros ?? 1}
              required
            />
          </label>
        </div>
        <footer className="task-editor-actions">
          {task && (
            <button type="button" className="task-action task-delete" onClick={() => remove(task)}>
              Delete task
            </button>
          )}
          <button className="task-primary" type="submit">
            {task ? "Save changes" : "Create task"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
