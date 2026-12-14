// -----------------------------------------------------------------------------
// Calendar helpers. ReCollect gives collection days as 'YYYY-MM-DD' of the
// city; "today" is the date in the zone of Gladys (TZ, injected by the
// supervisor). Day arithmetic runs on those strings at UTC midnight, where no
// day lasts 23 or 25 hours.
// -----------------------------------------------------------------------------

import { LOCALES } from './messages.js';

const DAY_MS = 24 * 60 * 60 * 1000;

const utc = (date) => {
  const [year, month, day] = date.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
};

/** 'YYYY-MM-DD' plus a number of days. */
export const addDays = (date, days) =>
  new Date(utc(date) + days * DAY_MS).toISOString().slice(0, 10);

/** Whole days from `from` to `to` (both 'YYYY-MM-DD'). */
export const daysBetween = (from, to) => Math.round((utc(to) - utc(from)) / DAY_MS);

const formatters = new Map();

/**
 * The local date and hour of an instant in a time zone (`undefined`: the zone
 * of the process, TZ).
 * @returns {{ date: string, hour: number }}
 */
export function localTime(ms, zone) {
  const key = zone ?? '';
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: zone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      hourCycle: 'h23',
    });
    formatters.set(key, formatter);
  }
  const parts = Object.fromEntries(
    formatter.formatToParts(new Date(ms)).map(({ type, value }) => [type, value]),
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) % 24 };
}

/** "Thursday, December 17" / "jeudi 17 décembre", of a 'YYYY-MM-DD'. */
export function longDate(date, language) {
  return new Date(utc(date)).toLocaleDateString(LOCALES[language] ?? LOCALES.en, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  });
}

/** "Thu, Dec 17" / "jeu. 17 déc.", of a 'YYYY-MM-DD'. */
export function shortDate(date, language) {
  return new Date(utc(date)).toLocaleDateString(LOCALES[language] ?? LOCALES.en, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
}
