import { useEffect, useMemo, useState } from "react";
import TaskEditor from "../components/tasks/TaskEditor";
import TaskProgress from "../components/tasks/TaskProgress";
import { useTasksStore, type Task, type TaskDetails } from "../stores/tasksStore";
import { useTimerStore } from "../stores/timerStore";
import "./Tasks.css";

const filters = ["All", "Pending", "Completed"] as const;
const emptyMessages = {
  All: "Create a task to plan your next focus session.",
  Pending: "No pending tasks.",
  Completed: "No completed tasks yet.",
};

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

export default function Tasks() {
  const {
    tasks,
    activeTaskId,
    addTask,
    updateTask,
    deleteTask,
    toggleCompletion,
    setActiveTask,
  } = useTasksStore();
  const sessions = useTimerStore((state) => state.sessions);
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const [editor, setEditor] = useState<{ task: Task | null } | null>(null);
  const [today, setToday] = useState(() => new Date().toDateString());

  useEffect(() => {
    const midnight = new Date();
    midnight.setHours(24, 0, 0, 0);
    const timeout = window.setTimeout(
      () => setToday(new Date().toDateString()),
      midnight.getTime() - Date.now()
    );
    return () => window.clearTimeout(timeout);
  }, [today]);

  const { completedByTask, pomodorosToday, minutesToday } = useMemo(() => {
    const completedByTask = new Map<string, number>();
    let pomodorosToday = 0;
    let minutesToday = 0;

    for (const session of sessions) {
      if (session.mode !== "focus" || !session.taskId) continue;

      completedByTask.set(session.taskId, (completedByTask.get(session.taskId) ?? 0) + 1);
      if (new Date(session.completedAt).toDateString() === today) {
        pomodorosToday += 1;
        minutesToday += session.duration;
      }
    }

    return { completedByTask, pomodorosToday, minutesToday };
  }, [sessions, today]);

  const completedToday = tasks.filter(
    (task) => task.completedAt && new Date(task.completedAt).toDateString() === today
  ).length;
  const pendingTasks = tasks.filter((task) => !task.completedAt);
  const remainingSessions = pendingTasks.reduce(
    (total, task) => total + Math.max(task.estimatedPomodoros - (completedByTask.get(task.id) ?? 0), 0),
    0
  );
  const progressTotal = completedToday + pendingTasks.length;
  const dailyProgress = progressTotal ? Math.round(100 * completedToday / progressTotal) : 0;

  const visibleTasks = tasks.filter((task) =>
    filter === "All" || Boolean(task.completedAt) === (filter === "Completed")
  );

  function saveTask(details: TaskDetails) {
    if (editor?.task) {
      updateTask(editor.task.id, details);
    } else {
      addTask(details);
      if (filter === "Completed") setFilter("All");
    }
  }

  return (
    <section className="tasks-page fh-page fh-scroll" tabIndex={0} aria-labelledby="tasks-title">
      <header className="tasks-heading">
        <span className="tasks-eyebrow fh-eyebrow">PERSONAL WORKSPACE</span>
        <h1 id="tasks-title" className="fh-page-title">Small steps, big things.</h1>
        <p>Make progress at your own pace.</p>
      </header>

      <div className="tasks-summary">
        <div className="tasks-stat"><strong>{pendingTasks.length}</strong><span>To do</span></div>
        <div className="tasks-stat"><strong>{completedToday}</strong><span>Completed today</span></div>
        <div className="tasks-stat"><strong>{remainingSessions}</strong><span>Sessions remaining</span></div>
      </div>
      <p className="tasks-focus-stats">
        Today: {pomodorosToday} task Pomodoros · {minutesToday} task focus minutes
      </p>

      <div className="tasks-workspace">
        <div className="tasks-toolbar">
          <div className="tasks-filters" role="group" aria-label="Filter tasks">
            {filters.map((value) => (
              <button
                key={value}
                className={filter === value ? "is-selected" : undefined}
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
              >
                {value}
              </button>
            ))}
          </div>
          <button className="tasks-primary" onClick={() => setEditor({ task: null })}>
            + New task
          </button>
        </div>

        <div className="tasks-list">
          {visibleTasks.length === 0 ? (
            <p className="tasks-empty">{emptyMessages[filter]}</p>
          ) : (
            visibleTasks.map((task) => {
              const active = task.id === activeTaskId;
              const completed = Boolean(task.completedAt);
              return (
                <div
                  className={`task-row${active ? " is-active" : ""}${completed ? " is-complete" : ""}`}
                  key={task.id}
                >
                  <div className="task-row-main">
                    <input
                      type="checkbox"
                      className="task-checkbox"
                      aria-label={`Mark ${task.title} complete`}
                      checked={completed}
                      onChange={() => toggleCompletion(task.id)}
                    />
                    <div className="task-info">
                      <span className="task-title">{task.title}</span>
                      <span className={`task-priority ${task.priority.toLowerCase()}`}>
                        {task.priority}
                      </span>
                    </div>
                    <div className="task-row-actions">
                      <button
                        className="task-action"
                        aria-label={`Edit ${task.title}`}
                        onClick={() => setEditor({ task })}
                      >
                        Edit
                      </button>
                      {!completed && (
                        <button
                          className="task-action"
                          aria-label={`Active task: ${task.title}`}
                          aria-pressed={active}
                          onClick={() => setActiveTask(active ? null : task.id)}
                        >
                          {active ? "Active" : "Set active"}
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="task-row-progress">
                    <TaskProgress
                      completed={completedByTask.get(task.id) ?? 0}
                      estimated={task.estimatedPomodoros}
                      showSessionBlooms
                    />
                    {task.completedAt ? (
                      <time className="task-status" dateTime={task.completedAt}>
                        Completed {dateFormat.format(new Date(task.completedAt))}
                      </time>
                    ) : active && (
                      <span className="task-status">Selected for focus</span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="tasks-progress">
          <div className="tasks-progress-label">
            <span id="tasks-progress-title">Today’s completion progress</span>
            <span aria-hidden="true">{dailyProgress}%</span>
          </div>
          <div
            className="tasks-progress-track"
            role="progressbar"
            aria-labelledby="tasks-progress-title"
            aria-valuenow={dailyProgress}
          >
            <div className="tasks-progress-fill" style={{ width: `${dailyProgress}%` }} />
          </div>
        </div>
      </div>

      {editor && (
        <TaskEditor
          task={editor.task}
          onSave={saveTask}
          onDelete={deleteTask}
          onClose={() => setEditor(null)}
        />
      )}
    </section>
  );
}
