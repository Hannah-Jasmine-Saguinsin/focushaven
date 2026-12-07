export type Session = { id: string; completedAt: string; minutes: number; taskTitle?: string };
export type Period = "Week" | "Month" | "All time";
export type Completion = { id: string; completedAt: string };

export const dayKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export const shift = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

export const sum = (sessions: Session[]) =>
  sessions.reduce((minutes, session) => minutes + session.minutes, 0);

export function duration(minutes: number) {
  const rounded = Math.round(minutes);
  return `${Math.floor(rounded / 60)}h ${rounded % 60}m`;
}

export function startOfWeek(date: Date) {
  return shift(date, -((date.getDay() + 6) % 7));
}

export function validSessions(rows: Session[]) {
  const seen = new Set<string>();
  return rows.filter((session) => {
    if (!session.id || seen.has(session.id) ||
        !Number.isFinite(Date.parse(session.completedAt)) ||
        !Number.isFinite(session.minutes) || session.minutes <= 0) {
      return false;
    }

    seen.add(session.id);
    return true;
  });
}

export function inPeriod(iso: string, period: Period, now: Date) {
  const timestamp = Date.parse(iso);
  const start = period === "Week"
    ? startOfWeek(now)
    : new Date(now.getFullYear(), now.getMonth(), 1);

  return Number.isFinite(timestamp) && timestamp <= now.getTime() &&
    (period === "All time" || timestamp >= start.getTime());
}

export function streaks(rows: Session[], now: Date) {
  const days = new Set(rows
    .filter((session) => Date.parse(session.completedAt) <= now.getTime())
    .map((session) => dayKey(new Date(session.completedAt))));

  let date = days.has(dayKey(now)) ? now : shift(now, -1);
  let current = 0;

  while (days.has(dayKey(date))) {
    current++;
    date = shift(date, -1);
  }

  let best = 0;
  let run = 0;
  let previous = "";

  for (const key of [...days].sort()) {
    const [year, month, day] = key.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    run = previous === dayKey(shift(date, -1)) ? run + 1 : 1;
    best = Math.max(best, run);
    previous = key;
  }

  return { current, best };
}

export function buckets(rows: Session[], period: Period, now: Date) {
  const selected = rows.filter((session) => inPeriod(session.completedAt, period, now));

  if (period === "Week") {
    const monday = startOfWeek(now);
    return Array.from({ length: 7 }, (_, index) => {
      const date = shift(monday, index);
      return {
        label: date.toLocaleDateString(undefined, { weekday: "short" }),
        minutes: sum(selected.filter((session) => dayKey(new Date(session.completedAt)) === dayKey(date))),
      };
    });
  }

  if (period === "Month") {
    const count = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    return Array.from({ length: Math.ceil(count / 7) }, (_, index) => ({
      label: `${index * 7 + 1}–${Math.min(count, index * 7 + 7)}`,
      minutes: sum(selected.filter((session) =>
        Math.floor((new Date(session.completedAt).getDate() - 1) / 7) === index)),
    }));
  }

  const totals = new Map<string, number>();
  const first = selected.reduce(
    (earliest, session) => Math.min(earliest, Date.parse(session.completedAt)),
    now.getTime()
  );
  const begin = new Date(first);
  const yearly = (now.getFullYear() - begin.getFullYear()) * 12 +
    now.getMonth() - begin.getMonth() > 23;
  const key = (date: Date) => yearly
    ? String(date.getFullYear())
    : `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

  let date = new Date(begin.getFullYear(), yearly ? 0 : begin.getMonth(), 1);
  while (date <= now) {
    totals.set(key(date), 0);
    date = yearly
      ? new Date(date.getFullYear() + 1, 0, 1)
      : new Date(date.getFullYear(), date.getMonth() + 1, 1);
  }

  for (const session of selected) {
    const bucket = key(new Date(session.completedAt));
    totals.set(bucket, (totals.get(bucket) ?? 0) + session.minutes);
  }

  return [...totals].map(([label, minutes]) => ({ label, minutes }));
}

export function calendar(rows: Session[], now: Date) {
  const start = shift(startOfWeek(now), -77);
  const totals = new Map<string, { minutes: number; count: number }>();

  for (const session of rows) {
    if (Date.parse(session.completedAt) > now.getTime()) continue;
    const key = dayKey(new Date(session.completedAt));
    const { minutes, count } = totals.get(key) ?? { minutes: 0, count: 0 };
    totals.set(key, { minutes: minutes + session.minutes, count: count + 1 });
  }

  const today = dayKey(now);
  return Array.from({ length: 84 }, (_, index) => {
    const date = shift(start, index);
    const key = dayKey(date);
    return { date, key, future: key > today, ...(totals.get(key) ?? { minutes: 0, count: 0 }) };
  });
}

export function exportCSV(rows: Session[]) {
  const cell = (value: unknown) => {
    let text = String(value ?? "");
    if (/^[\s]*[=+\-@\t\r\n]/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
  };

  const csv = [
    ["Session ID", "Completed at (ISO)", "Focus minutes", "Task"],
    ...rows.map((session) => [session.id, session.completedAt, session.minutes, session.taskTitle ?? ""]),
  ].map((row) => row.map(cell).join(",")).join("\r\n");

  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "focushaven-focus-history.csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
