import { useEffect, useState } from "react";
import {
  buckets, calendar, duration, exportCSV, inPeriod, streaks, sum, validSessions,
  type Completion, type Period, type Session,
} from "./analytics";
import "./insights.css";

interface Props {
  sessions: Session[];
  completions: Completion[];
  unlocked: string[];
  unlock: (ids: string[]) => void;
  now?: Date;
}

const periods: Period[] = ["Week", "Month", "All time"];

function Bloom({ earned = false }: { earned?: boolean }) {
  return (
    <span aria-hidden="true" className={earned ? "ins-bloom earned" : "ins-bloom"}>
      <i /><i /><i /><i />
    </span>
  );
}

export default function InsightsView({
  sessions, completions, unlocked, unlock, now = new Date(),
}: Props) {
  const [period, setPeriod] = useState<Period>("Week");
  const [expanded, setExpanded] = useState(false);
  const [activeDay, setActiveDay] = useState<string | null>(null);
  const rows = validSessions(sessions).filter((session) => Date.parse(session.completedAt) <= now.getTime());
  const selected = rows.filter((session) => inPeriod(session.completedAt, period, now));
  const streak = streaks(rows, now);
  const milestones = [
    { id: "first", name: "First Bloom", desc: "1 focus session", value: rows.length, target: 1 },
    { id: "root", name: "Taking Root", desc: "10 focus sessions", value: rows.length, target: 10 },
    { id: "full", name: "In Full Bloom", desc: "25 focus sessions", value: rows.length, target: 25 },
    { id: "steady", name: "Steady Growth", desc: "3-day streak", value: streak.best, target: 3 },
    { id: "golden", name: "Golden Hour", desc: "10 hours of focus", value: sum(rows) / 60, target: 10 },
    { id: "flourish", name: "Flourishing", desc: "100 focus sessions", value: rows.length, target: 100 },
  ];
  const pending = milestones
    .filter(({ id, value, target }) => value >= target && !unlocked.includes(id))
    .map(({ id }) => id)
    .join(",");

  useEffect(() => {
    if (pending) unlock(pending.split(","));
  }, [pending, unlock]);

  const bars = buckets(rows, period, now);
  const max = Math.max(25, Math.ceil(Math.max(0, ...bars.map(({ minutes }) => minutes)) / 25) * 25);
  const width = Math.max(480, bars.length * 48 + 60);
  const step = (width - 60) / Math.max(1, bars.length);
  const days = calendar(rows, now);
  const detail = days.find(({ key }) => key === activeDay);
  const history = [...selected].sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt));
  const completedTasks = new Set(
    completions.filter(({ completedAt }) => inPeriod(completedAt, period, now)).map(({ id }) => id)
  ).size;
  const totalTime = duration(sum(selected));
  const stats = [
    { label: "Focus time", value: totalTime, desc: "Time invested in yourself" },
    { label: "Pomodoros", value: selected.length, desc: "Completed focus sessions" },
    { label: "Tasks completed", value: completedTasks, desc: "Small victories" },
    { label: "Current streak", value: `${streak.current} days`, desc: "One day at a time · all time" },
  ];

  return (
    <section className="ins-page fh-page fh-scroll" tabIndex={0} aria-labelledby="insights-title">
      <header className="ins-header">
        <div className="ins-eyebrow fh-eyebrow">YOUR FOCUS JOURNEY</div>
        <h1 id="insights-title" className="fh-page-title">Look how far you've grown.</h1>
        <p>Every little moment of focus counts.</p>
      </header>

      <div className="ins-toolbar">
        <h2>Your overview</h2>
        <div className="ins-tabs" role="group" aria-label="Statistics period">
          {periods.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={value === period}
              className={value === period ? "selected" : undefined}
              onClick={() => {
                setPeriod(value);
                setExpanded(false);
              }}
            >
              {value}
            </button>
          ))}
        </div>
      </div>

      <div className="ins-stats">
        {stats.map(({ label, value, desc }) => (
          <article className="ins-glass ins-stat" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
            <small>{desc}</small>
          </article>
        ))}
      </div>

      <div className="ins-layout">
        <article className="ins-glass ins-panel">
          <h2 id="rhythm-title" className="fh-section-title">Focus rhythm.</h2>
          <p>Time spent in focus sessions · minutes</p>
          <div className="ins-chart-scroll" role="region" aria-labelledby="rhythm-title" tabIndex={0}>
            <svg
              className="ins-chart"
              viewBox={`0 0 ${width} 210`}
              style={{ minWidth: width }}
              role="img"
              aria-label={`Focus activity: ${bars.map(({ label, minutes }) => `${label}: ${minutes} minutes`).join(", ")}`}
            >
              <defs>
                <linearGradient id="ins-gold" x1="0" y1="0" x2="0" y2="1">
                  <stop stopColor="var(--fh-accent-soft)" />
                  <stop offset="1" stopColor="var(--fh-chart)" />
                </linearGradient>
              </defs>
              {[0, 1, 2, 3, 4].map((index) => (
                <g key={index}>
                  <line
                    x1="42" x2={width - 10} y1={16 + index * 40} y2={16 + index * 40}
                    stroke="var(--fh-line)" strokeDasharray="3 5"
                  />
                  <text x="34" y={20 + index * 40} textAnchor="end">
                    {Math.round(max * (4 - index) / 4)}
                  </text>
                </g>
              ))}
              {bars.map(({ label, minutes }, index) => {
                const barWidth = Math.min(38, step * 0.62);
                const height = minutes / max * 160;
                const x = 44 + index * step + (step - barWidth) / 2;
                return (
                  <g key={label}>
                    <rect x={x} y={176 - height} width={barWidth} height={height} rx="5" fill="url(#ins-gold)">
                      <title>{`${label}: ${minutes} min`}</title>
                    </rect>
                    <text x={x + barWidth / 2} y="195" textAnchor="middle">{label}</text>
                  </g>
                );
              })}
            </svg>
          </div>
          {selected.length === 0 && <p className="ins-empty">Your first focus session will appear here.</p>}
          <footer className="ins-total">
            <span>Total focus time</span>
            <strong>{totalTime}</strong>
          </footer>
        </article>

        <article className="ins-glass ins-panel">
          <h2 className="fh-section-title">Your focus garden.</h2>
          <p>Good things grow with time.</p>
          <div className="ins-garden">
            {milestones.map(({ id, name, desc, value, target }) => {
              const earned = unlocked.includes(id) || value >= target;
              return (
                <div className="ins-achievement" key={id}>
                  <Bloom earned={earned} />
                  <strong>{name}</strong>
                  <small>{desc}</small>
                  {earned ? (
                    <span className="ins-earned">Unlocked</span>
                  ) : (
                    <>
                      <div
                        className="ins-progress" role="progressbar" aria-label={name}
                        aria-valuemin={0} aria-valuemax={target} aria-valuenow={Math.min(value, target)}
                      >
                        <i style={{ width: `${Math.min(100, value / target * 100)}%` }} />
                      </div>
                      <small>{Math.floor(value * 10) / 10}/{target}</small>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </article>

        <article className="ins-glass ins-panel">
          <h2 className="fh-section-title">A season of focus.</h2>
          <p>Your activity over the last 12 calendar weeks, including this week.</p>
          <div className="ins-calendar-wrap">
            <div className="ins-calendar-labels">
              {["Mon", "", "Wed", "", "Fri", "", "Sun"].map((label, index) => <span key={index}>{label}</span>)}
            </div>
            <div className="ins-calendar">
              {days.map(({ key, date, future, minutes, count }, index) => {
                const level = minutes === 0 ? 0 : minutes <= 25 ? 1 : minutes <= 60 ? 2 : minutes <= 120 ? 3 : 4;
                const label = `${date.toLocaleDateString()}: ${minutes} minutes, ${count} sessions`;
                return (
                  <button
                    key={key}
                    type="button"
                    disabled={future}
                    className={`ins-day level-${level}`}
                    style={{ gridColumn: Math.floor(index / 7) + 1, gridRow: index % 7 + 1 }}
                    aria-label={label}
                    title={label}
                    onMouseEnter={() => setActiveDay(key)}
                    onFocus={() => setActiveDay(key)}
                    onClick={() => setActiveDay(key)}
                  />
                );
              })}
            </div>
          </div>
          <p className="ins-day-detail" aria-live="polite">
            {detail
              ? `${detail.date.toLocaleDateString()} · ${detail.minutes} min · ${detail.count} sessions`
              : "Select a day to explore your activity."}
          </p>
          <div className="ins-legend">
            Less{[0, 1, 2, 3, 4].map((level) => <i key={level} className={`level-${level}`} />)}More
          </div>
        </article>

        <article className="ins-glass ins-panel">
          <div className="ins-history-head">
            <div>
              <h2 className="fh-section-title">Moments of focus.</h2>
              <p>Your completed sessions.</p>
            </div>
            <button type="button" className="ins-pill" disabled={!history.length} onClick={() => exportCSV(history)}>
              Export CSV
            </button>
          </div>
          {history.length === 0 ? (
            <p className="ins-empty">No completed sessions in this period yet.</p>
          ) : (
            <div className="ins-history">
              {(expanded ? history : history.slice(0, 5)).map(({ id, taskTitle, completedAt, minutes }) => (
                <div className="ins-history-row" key={id}>
                  <Bloom earned />
                  <div>
                    <strong>{taskTitle || "Personal focus session"}</strong>
                    <small>{new Date(completedAt).toLocaleString()}</small>
                  </div>
                  <span>{minutes} min</span>
                </div>
              ))}
            </div>
          )}
          {history.length > 5 && (
            <button type="button" className="ins-pill ins-more" onClick={() => setExpanded(!expanded)}>
              {expanded ? "Show less" : "View all sessions"}
            </button>
          )}
        </article>
      </div>
    </section>
  );
}
