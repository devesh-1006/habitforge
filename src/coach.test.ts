import { expect, test } from "vitest";
import { focusForToday } from "./coach";

const monday = new Date(2026, 11, 28, 0, 15);
const weekly = { weekdays: [1], completedDates: ["2026-11-30"] };

test("prioritizes the least consistent pending habit", () => {
  const strong = { ...weekly, completedDates: ["2026-12-07", "2026-12-14", "2026-12-21"] };
  const result = focusForToday([strong, weekly], monday);
  expect(result.focus).toMatchObject({ habit: weekly, hits: 1, total: 4, score: 0.25 });
});

test("excludes completed and unscheduled habits", () => {
  const result = focusForToday([
    { ...weekly, completedDates: ["2026-12-28"] },
    { ...weekly, weekdays: [2] },
  ], monday);
  expect(result.due).toBe(1);
  expect(result.pending).toHaveLength(0);
});

test("avoids predictions before two observed weeks", () => {
  expect(focusForToday([], monday).due).toBe(0);
  expect(focusForToday([{ ...weekly, completedDates: ["2026-12-21"] }], monday).focus).toBeUndefined();
});
