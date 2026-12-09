/**
 * Milliseconds in one day.
 */
const DAY_MS = 86_400_000;

/**
 * Today's date at local midnight, the reference for every countdown.
 */
export function startOfToday(): Date {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

/**
 * Whole days from `today` to a `YYYY-MM-DD` calendar date, read in local
 * time: 0 on the day itself, negative once it has passed.
 */
export function daysUntil(date: string, today: Date): number {
  const [year, month, day] = date.split("-").map(Number);
  const target = new Date(year, month - 1, day);
  return Math.round((target.getTime() - today.getTime()) / DAY_MS);
}

/**
 * True when a deadline exists and is before today. A null deadline (not
 * announced) is never passed.
 */
export function isDeadlinePassed(
  deadline: string | null,
  today: Date,
): boolean {
  return deadline !== null && daysUntil(deadline, today) < 0;
}
