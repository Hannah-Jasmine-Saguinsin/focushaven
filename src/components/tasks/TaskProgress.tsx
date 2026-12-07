import "./TaskProgress.css";

interface TaskProgressProps {
  completed: number;
  estimated: number;
  showSessionBlooms?: boolean;
}

export default function TaskProgress({ completed, estimated, showSessionBlooms }: TaskProgressProps) {
  const bloom = `${import.meta.env.BASE_URL}branding/bloom.webp`;

  if (showSessionBlooms) {
    return (
      <>
        <span className="task-blooms" aria-hidden="true">
          {Array.from({ length: Math.min(estimated, 6) }, (_, index) => (
            <img
              key={index}
              className={index < completed ? "task-bloom-filled" : "task-bloom-empty"}
              src={bloom}
              alt=""
            />
          ))}
        </span>
        <span>{completed} / {estimated} Pomodoros</span>
      </>
    );
  }

  const unfilled = 100 * (1 - Math.min(completed / estimated, 1));

  return (
    <span className="task-progress">
      <span className="task-progress-bloom" aria-hidden="true">
        <img src={bloom} alt="" />
        <img src={bloom} alt="" style={{ clipPath: `inset(0 ${unfilled}% 0 0)` }} />
      </span>
      <span>{completed} / {estimated} Pomodoros</span>
    </span>
  );
}
