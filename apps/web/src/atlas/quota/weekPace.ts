// [Atlas] A3 : le rythme de la semaine. Jarvis : chaque compte part de sa vraie remise à zéro (Louis : le vendredi).
const WEEK_MS = 7 * 86_400_000;

export interface WeekQuota {
  readonly used: number;
  readonly resetsAt: string | undefined;
}

/** Part de la semaine écoulée, d'après sa fin ; null : fin inconnue ou déjà passée. */
export function weekElapsed(resetsAt: string | undefined, now: number): number | null {
  const left = Date.parse(resetsAt ?? "") - now;
  return left >= 0 ? Math.max(0, 1 - left / WEEK_MS) : null;
}

// Somme des quotas semaine et écart au rythme linéaire, en points de quota (positif = en avance sur la dépense).
export function weekPace(weeks: ReadonlyArray<WeekQuota>, now: number) {
  const known = weeks.flatMap(({ used, resetsAt }) => {
    const elapsed = weekElapsed(resetsAt, now);
    return elapsed === null ? [] : [{ used, elapsed }];
  });
  if (known.length === 0) return null;
  const max = known.length * 100;
  const total = known.reduce((sum, week) => sum + week.used, 0);
  const elapsed = known.reduce((sum, week) => sum + week.elapsed, 0) / known.length;
  return { total, max, elapsed, delta: Math.round(total - elapsed * max) };
}
