/**
 * Computes the current calendar year in Asia/Kolkata (IST) at call time.
 */
export function getCurrentKolkataYear(now: Date = new Date()): number {
  const formatted = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
  }).format(now);
  return Number.parseInt(formatted, 10);
}
