import type { Habit } from "./api";

type Schedule = Pick<Habit, "weekdays" | "completedDates">;

// Fit a Bernoulli model for today's weekday. Two pseudo-observations
// shrink sparse weekday estimates toward the habit's overall rate.
export function focusForToday<T extends Schedule>(habits: T[], now: Date) {
  const days = Array.from({ length: 29 }, (_, offset) => {
    const date = new Date(now);
    date.setDate(date.getDate() - offset);
    const pad = (n: number) => String(n).padStart(2, "0");
    return {
      key: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
      weekday: date.getDay(),
    };
  });
  const today = days[0];
  const due = habits.filter(h => h.weekdays.includes(today.weekday));
  const pending = due.filter(h => !h.completedDates.includes(today.key));
  const ranked = pending.flatMap(habit => {
    const logged = new Set(habit.completedDates);
    // The API has no creation date. Avoid counting days before the first log.
    const first = habit.completedDates.filter(d => d < today.key).sort()[0];
    if (!first) return [];
    const history = days.slice(1).filter(d =>
      d.key >= first && habit.weekdays.includes(d.weekday)
    );
    const same = history.filter(d => d.weekday === today.weekday);
    if (same.length < 2) return [];
    const hits = same.filter(d => logged.has(d.key)).length;
    const rate = history.filter(d => logged.has(d.key)).length / history.length;
    const score = (hits + 2 * rate) / (same.length + 2);
    return [{ habit, hits, total: same.length, score }];
  }).sort((a, b) => a.score - b.score);
  return { due: due.length, pending, focus: ranked[0] };
}
