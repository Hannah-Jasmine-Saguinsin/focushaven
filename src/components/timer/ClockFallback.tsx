import { useTimerStore, hasStartedSession } from "../../stores/timerStore";
import { formatClock } from "../../scenes/timer/ClockDisplay";
import { toggleClockTimer } from "../../scenes/timer/Clock";

export default function ClockFallback({ readOnly = false }: { readOnly?: boolean }) {
  const remaining = useTimerStore((state) => state.remaining);
  const running = useTimerStore((state) => state.running);
  const reset = useTimerStore((state) => state.reset);
  const paused = useTimerStore(hasStartedSession);

  return (
    <div className="scene-fallback">
      <p role="status">3D clock is unavailable.</p>
      <output aria-label={readOnly ? "Preview time" : "Time remaining"} role="timer">
        {formatClock(remaining)}
      </output>
      {!readOnly && <div className="scene-fallback-actions">
        <button type="button" className="mode-button selected" onClick={toggleClockTimer}>
          {running ? "Pause" : paused ? "Resume" : "Start"}
        </button>
        <button type="button" className="mode-button" onClick={reset}>Reset</button>
      </div>}
    </div>
  );
}
