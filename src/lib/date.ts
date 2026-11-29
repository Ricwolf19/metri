/** Date helpers shared across features (timestamps are stored as epoch-ms Dates). */

/** 24 hours in ms: a span to count back by, not a calendar day (a DST change makes one 23 or 25). */
export const DAY_MS = 86_400_000;

/** Local `yyyy-mm-dd` for a date — stable key/label, not affected by timezone shifts. */
export const formatYmd = (d: Date): string => {
  const y = d.getFullYear();
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${y}-${m}-${day}`;
};

/** Local midnight of a 'YYYY-MM-DD' key, in epoch ms. */
export const dayStartMs = (ymd: string): number => {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, m - 1, d).getTime();
};
