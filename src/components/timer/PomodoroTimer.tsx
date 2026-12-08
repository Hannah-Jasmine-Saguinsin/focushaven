import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { Link } from "react-router-dom";

import TimerScene, { type TimerView } from "../../scenes/TimerScene";
import { formatClock } from "../../scenes/timer/ClockDisplay";
import { toggleClockTimer } from "../../scenes/timer/Clock";
import ClockCustomizer from "./ClockCustomizer";
import { CameraToolbar } from "../CameraToolbar";
import TaskProgress from "../tasks/TaskProgress";
import { useTasksStore } from "../../stores/tasksStore";
import { useLocalDay } from "../../hooks/useLocalDay";

import {
  durationLimits,
  useTimerStore,
  type TimerMode,
} from "../../stores/timerStore";

import "./PomodoroTimer.css";

const sessionBloomCount = 4;
const bloomAsset = `${import.meta.env.BASE_URL}branding/bloom.webp`;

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
  const [animatedSessionId, setAnimatedSessionId] = useState<string>();
  const [clockUnavailable, setClockUnavailable] = useState(false);
  const view = useRef<TimerView>(null);
  const customizeButton = useRef<HTMLButtonElement>(null);
  const gesture = useRef({ pointers: new Set<number>(), x: 0, y: 0, blocked: false, lastWheel: -Infinity });
  const closeSettings = useCallback(() => {
    setShowSettings(false);
    customizeButton.current?.focus();
  }, []);

  const {
    mode,
    durations,
    remaining,
    sessions,
    setMode,
    setDuration,
  } = useTimerStore();

  const activeTask = useTasksStore((state) =>
    state.tasks.find((task) => task.id === state.activeTaskId && !task.completedAt)
  );
  const completedForTask = activeTask
    ? sessions.filter((session) => session.mode === "focus" && session.taskId === activeTask.id).length
    : 0;

  const today = useLocalDay();

  const focusSessionsToday = sessions.filter(
    (session) =>
      session.mode === "focus" &&
      new Date(
        session.completedAt
      ).toDateString() === today
  );
  const completedToday = focusSessionsToday.length;
  const lastSessionToday = focusSessionsToday.at(-1)?.id;

  useEffect(() => useTimerStore.subscribe(({ sessions }, previous) => {
    if (!previous.running || sessions.length <= previous.sessions.length) return;
    const completed = sessions.at(-1);
    if (completed?.mode === "focus") setAnimatedSessionId(completed.id);
  }), []);

  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    const state = gesture.current;
    state.blocked = state.pointers.size > 0;
    if (!state.blocked) {
      state.x = event.clientX;
      state.y = event.clientY;
    }
    state.pointers.add(event.pointerId);
  }

  function pointerMove(event: PointerEvent<HTMLDivElement>) {
    const state = gesture.current;
    if (state.pointers.has(event.pointerId) && Math.hypot(event.clientX - state.x, event.clientY - state.y) > 5) {
      state.blocked = true;
    }
  }

  function pointerEnd(event: PointerEvent<HTMLDivElement>) {
    gesture.current.pointers.delete(event.pointerId);
  }

  return (
    <section
      className="pomodoro"
      aria-label="Pomodoro timer"
    >
      <div className="timer-heading">
        <h1 id="focus-title">Time to focus.</h1>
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

      <div
        className="clock-viewport"
        tabIndex={0}
        role="group"
        aria-label="Clock controls"
        aria-describedby="clock-keyboard-help"
        aria-keyshortcuts="Enter Space R"
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey) return;
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            if (!event.repeat) toggleClockTimer();
          } else if (event.key.toLowerCase() === "r") {
            event.preventDefault();
            if (!event.repeat) useTimerStore.getState().reset();
          }
        }}
        onPointerDownCapture={pointerDown}
        onPointerMoveCapture={pointerMove}
        onPointerUpCapture={pointerEnd}
        onLostPointerCapture={pointerEnd}
        onPointerCancelCapture={(event) => {
          pointerEnd(event);
          gesture.current.blocked = true;
        }}
        onWheelCapture={() => {
          gesture.current.lastWheel = performance.now();
          if (gesture.current.pointers.size > 0) gesture.current.blocked = true;
        }}
      >
        <TimerScene
          viewRef={view}
          onUnavailable={setClockUnavailable}
          canActivate={() => {
            const state = gesture.current;
            return !state.blocked && state.pointers.size === 0 && performance.now() - state.lastWheel > 140;
          }}
        />
      </div>
      <span className="clock-time-accessible" id="clock-keyboard-help">
        Press Enter or Space to start, pause, or resume. Press R to reset the timer.
      </span>
      {!clockUnavailable && <span className="clock-time-accessible" role="timer" aria-label="Time remaining">
        {formatClock(remaining)}
      </span>}

      <div className="clock-toolbar">
        <button
          type="button"
          className="mode-button selected clock-customize"
          ref={customizeButton}
          aria-expanded={showSettings}
          aria-controls={showSettings ? "clock-customizer" : undefined}
          onClick={() => showSettings ? closeSettings() : setShowSettings(true)}
        >
          Customize
        </button>
        {!clockUnavailable && <CameraToolbar
          label="Clock camera"
          onCamera={(action) => {
            if (action === "out") view.current?.zoomOut();
            else if (action === "in") view.current?.zoomIn();
            else view.current?.reset();
          }}
        />}
      </div>

      <div className="session-progress">
        <div className="session-blooms" aria-hidden="true">
          {Array.from({ length: sessionBloomCount }, (_, index) => {
            const completed = index < completedToday;
            const animate = animatedSessionId && animatedSessionId === lastSessionToday &&
              index === Math.min(completedToday, sessionBloomCount) - 1;
            return (
              <span key={index} className="session-bloom">
                {completed ? (
                  <span
                    key={animate ? animatedSessionId : undefined}
                    className={animate ? "session-bloom-image is-blooming" : "session-bloom-image"}
                  >
                    <img src={bloomAsset} alt="" />
                  </span>
                ) : (
                  <span className="session-bloom-outline"><i /><i /><i /><i /></span>
                )}
              </span>
            );
          })}
        </div>
        <p className="session-progress-text" role="status">
          <strong>{completedToday}</strong> focus {completedToday === 1 ? "session" : "sessions"} today
        </p>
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
                    min={durationLimits.min}
                    max={durationLimits.max}
                    key={durations[item.value]}
                    defaultValue={durations[item.value]}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") event.currentTarget.blur();
                    }}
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

    </section>
  );
}
