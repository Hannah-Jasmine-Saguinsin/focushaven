import { useEffect, useMemo, useState } from "react";
import InsightsView from "../features/insights/InsightsView";
import { useTasksStore } from "../stores/tasksStore";
import { useTimerStore } from "../stores/timerStore";

export default function Insights() {
  const sessions = useTimerStore((state) => state.sessions);
  const unlocked = useTimerStore((state) => state.unlockedMilestones);
  const unlock = useTimerStore((state) => state.unlockMilestones);
  const tasks = useTasksStore((state) => state.tasks);
  const [, refreshDate] = useState(0);

  useEffect(() => {
    let timeout: number;

    function scheduleMidnight() {
      const now = new Date();
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timeout = window.setTimeout(updateDate, midnight.getTime() - now.getTime());
    }

    function updateDate() {
      window.clearTimeout(timeout);
      refreshDate((value) => value + 1);
      scheduleMidnight();
    }

    scheduleMidnight();
    window.addEventListener("focus", updateDate);
    return () => {
      window.removeEventListener("focus", updateDate);
      window.clearTimeout(timeout);
    };
  }, []);

  const focusSessions = useMemo(
    () => sessions.flatMap((session) => session.mode === "focus" ? [{
      id: session.id,
      completedAt: session.completedAt,
      minutes: session.duration,
      taskTitle: session.taskTitle,
    }] : []),
    [sessions]
  );

  const completions = useMemo(
    () => tasks.flatMap(({ id, completedAt }) => completedAt ? [{ id, completedAt }] : []),
    [tasks]
  );

  return (
    <InsightsView
      sessions={focusSessions}
      completions={completions}
      unlocked={unlocked}
      unlock={unlock}
    />
  );
}
