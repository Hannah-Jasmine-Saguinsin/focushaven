import { useCallback, useRef, useState } from "react";
import { Link } from "react-router-dom";

import TimerScene, { type TimerView } from "../../scenes/TimerScene";
import { formatClock } from "../../scenes/timer/ClockDisplay";
import ClockCustomizer from "./ClockCustomizer";
import TaskProgress from "../tasks/TaskProgress";
import { useTasksStore } from "../../stores/tasksStore";

import {
  useTimerStore,
  type TimerMode,
} from "../../stores/timerStore";

import "./PomodoroTimer.css";

const modes: {
  label: string;
  value: TimerMode;
}[] = [
  { label: "Focus", value: "focus" },
  { label: "Short Break", value: "shortBreak" },
  { label: "Long Break", value: "longBreak" },
];

export default function PomodoroTimer() {
  const [showSettings, setShowSettings] =
    useState(false);
  const view = useRef<TimerView>(null);
  const customizeButton = useRef<HTMLButtonElement>(null);
  const closeSettings = useCallback(() => {
    setShowSettings(false);
    customizeButton.current?.focus();
  }, []);

  const {
    mode,
    durations,
    running,
    remaining,
    sessions,
    setMode,
    setDuration,
    start,
    pause,
    reset,
  } = useTimerStore();

  const activeTask = useTasksStore((state) =>
    state.tasks.find((task) => task.id === state.activeTaskId && !task.completedAt)
  );
  const completedForTask = activeTask
    ? sessions.filter((session) => session.mode === "focus" && session.taskId === activeTask.id).length
    : 0;

  const today = new Date().toDateString();

  const completedToday = sessions.filter(
    (session) =>
      session.mode === "focus" &&
      new Date(
        session.completedAt
      ).toDateString() === today
  ).length;

  return (
    <section
      className="pomodoro"
      aria-label="Pomodoro timer"
    >
      <div className="timer-heading">
        <h1>Time to focus.</h1>
        <p>One session at a time.</p>
      </div>

      {/* Timer modes */}

      <div className="timer-modes">
        {modes.map((item) => (
          <button
            key={item.value}
            className={
              mode === item.value
                ? "mode-button selected"
                : "mode-button"
            }
            aria-pressed={mode === item.value}
            onClick={() => setMode(item.value)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Actual 3D clock */}

      <div className="clock-viewport">
        <TimerScene viewRef={view} />
      </div>
      <span className="clock-time-accessible" role="timer" aria-label="Time remaining">
        {formatClock(remaining)}
      </span>

      {/* Accessible controls */}

      <div className="clock-toolbar">
        <button
          onClick={running ? pause : start}
          disabled={remaining === 0}
        >
          {running ? "Pause" : "Start"}
        </button>

        <button onClick={reset}>
          Reset
        </button>

        <button
          ref={customizeButton}
          aria-expanded={showSettings}
          aria-controls={showSettings ? "clock-customizer" : undefined}
          onClick={() => showSettings ? closeSettings() : setShowSettings(true)}
        >
          Customize
        </button>
        <button type="button" aria-label="Zoom out" onClick={() => view.current?.zoomOut()}>−</button>
        <button type="button" aria-label="Zoom in" onClick={() => view.current?.zoomIn()}>+</button>
        <button type="button" onClick={() => view.current?.reset()}>Reset view</button>
      </div>

      {activeTask && (
        <div className="active-task-progress">
          <Link to="/tasks" aria-label={`Active task: ${activeTask.title}. Open Tasks`}>
            {activeTask.title}
          </Link>
          <TaskProgress completed={completedForTask} estimated={activeTask.estimatedPomodoros} />
        </div>
      )}

      {showSettings && (
        <ClockCustomizer
          close={closeSettings}
          durations={
            <div className="timer-settings">
              {modes.map((item) => (
                <label key={item.value}>
                  <span>{item.label}</span>
                  <input
                    type="number"
                    min={1}
                    max={120}
                    defaultValue={durations[item.value]}
                    onBlur={(event) => {
                      const input = event.currentTarget;
                      const value = input.valueAsNumber;
                      if (Number.isFinite(value) && value !== durations[item.value]) {
                        setDuration(item.value, value);
                        input.value = String(useTimerStore.getState().durations[item.value]);
                      } else if (!Number.isFinite(value)) {
                        input.value = String(durations[item.value]);
                      }
                    }}
                  />
                  <span>min</span>
                </label>
              ))}
            </div>
          }
        />
      )}

      {/* Session progress */}

      <div className="session-progress">
        <div className="session-blooms">
          {Array.from({ length: 4 }, (_, index) => (
            <img
              key={index}
              src={
                `${import.meta.env.BASE_URL}` +
                "branding/bloom.webp"
              }
              alt=""
              className={
                index < completedToday
                  ? "session-bloom completed"
                  : "session-bloom"
              }
            />
          ))}
        </div>

        <p>
          {completedToday} focus sessions today
        </p>
      </div>
    </section>
  );
}
