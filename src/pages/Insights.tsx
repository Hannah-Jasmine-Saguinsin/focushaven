import { useMemo } from "react";
import { useLocalDay } from "../hooks/useLocalDay";
import InsightsView from "../features/insights/InsightsView";
import { useTasksStore } from "../stores/tasksStore";
import { useTimerStore } from "../stores/timerStore";

export default function Insights() {
  const sessions = useTimerStore((state) => state.sessions);
  const unlocked = useTimerStore((state) => state.unlockedMilestones);
  const unlock = useTimerStore((state) => state.unlockMilestones);
  const tasks = useTasksStore((state) => state.tasks);
  useLocalDay();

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
