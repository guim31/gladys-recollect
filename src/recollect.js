// -----------------------------------------------------------------------------
// The public ReCollect API (no key, no account), as used by the city widgets
// and by the Home Assistant integration (aiorecollect):
//
//   GET /api/areas/<area>/services/waste            the waste service of an area: its id
//   GET /api/areas/<area>/services/waste/address-suggest?q=   addresses → place ids
//   GET /api/lookup/<lat>,<lon>.json                coordinates → place id (302 to /api/places/<id>)
//   GET /api/places/<place>/services/<service>/events?after=&before=&hide=reminder_only&locale=
//
// An event is a day of the zone of the place; its `flags` are what happens
// that day: pickups (event_type "pickup"), drop-off days, holidays. Only the
// pickups are kept, named by their `subject` in the locale asked (the cities
// translate them, or ReCollect does), else by their code.
// -----------------------------------------------------------------------------

import { addDays } from './clock.js';
import { HttpError, getJson } from './http.js';
import { PROBLEMS, render, say } from './messages.js';

export const API = 'https://api.recollect.net/api';
// Days read ahead: the widget shows up to ten collections, two months of
// fortnightly pickups at least.
export const READ_DAYS = 60;
const MAX_SUGGESTIONS = 5;
// The languages ReCollect translates the waste names into (checked on
// 2026-12-14: English, French, Spanish). Asked in German, it gives no name at
// all: English then.
export const API_LOCALES = { en: 'en', fr: 'fr', es: 'es', de: 'en' };

/** A problem of the configuration or of ReCollect, said in the four languages. */
export class Problem extends Error {
  constructor(code, params = {}) {
    super(say(PROBLEMS, 'en', code, params));
    this.code = code;
    this.text = render(PROBLEMS, code, params);
    // For the logs: never the address nor the area the user typed.
    this.logText = code === 'unavailable' ? this.message : `Configuration problem: ${code}`;
  }
}

/** ReCollect down or refusing: a Problem saying so. */
const unavailable = (err) => new Problem('unavailable', { error: err.message });

/** The waste service of an area: `{ serviceId, title }`. */
export async function areaService(fetchImpl, area) {
  try {
    const service = await getJson(
      fetchImpl,
      `${API}/areas/${encodeURIComponent(area)}/services/waste`,
    );
    const id = Number(service?.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new HttpError('no service id');
    }
    return { serviceId: String(id), title: String(service.title ?? '') };
  } catch (err) {
    throw err instanceof HttpError && err.status === 404
      ? new Problem('areaNotFound', { area })
      : unavailable(err);
  }
}

/** The addresses of an area matching a text: `[{ name, placeId, serviceId }]`. */
export async function suggestAddresses(fetchImpl, area, address) {
  let list;
  try {
    list = await getJson(
      fetchImpl,
      `${API}/areas/${encodeURIComponent(area)}/services/waste/address-suggest?q=${encodeURIComponent(address)}&locale=en`,
    );
  } catch (err) {
    throw err instanceof HttpError && err.status === 404
      ? new Problem('areaNotFound', { area })
      : unavailable(err);
  }
  return (Array.isArray(list) ? list : [])
    .filter((entry) => entry?.place_id && entry?.service_id)
    .slice(0, MAX_SUGGESTIONS)
    .map((entry) => ({
      name: String(entry.name ?? entry.place_id),
      placeId: String(entry.place_id),
      serviceId: String(entry.service_id),
    }));
}

/** The place id ReCollect gives to a pair of coordinates. */
export async function lookupPlace(fetchImpl, latitude, longitude) {
  const at = `${latitude.toFixed(4)},${longitude.toFixed(4)}`;
  try {
    const answer = await getJson(fetchImpl, `${API}/lookup/${at}.json`);
    const id = answer?.place?.id;
    if (!id) {
      throw new HttpError('no place id');
    }
    return String(id);
  } catch (err) {
    throw unavailable(err);
  }
}

/**
 * The name of a pickup flag: its subject, else its code made readable (a
 * city may leave a type untranslated: "Christmas_tree_and_leaf_collection").
 */
function typeName(flag) {
  const subject = String(flag.subject ?? '').trim();
  if (subject) {
    return subject;
  }
  const code = String(flag.name ?? '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return code ? code.charAt(0).toUpperCase() + code.slice(1) : '';
}

const isPickup = (flag) => (flag?.event_type ?? flag?.opts?.event_type) === 'pickup';

/**
 * The pickups of an events answer, from `today` on, one entry per day:
 * `[{ date: 'YYYY-MM-DD', types: ['Garbage', 'Green Bin'] }]`, by date.
 */
export function parsePickups(answer, today) {
  const days = new Map();
  for (const event of Array.isArray(answer?.events) ? answer.events : []) {
    const date = String(event?.day ?? '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < today || !Array.isArray(event.flags)) {
      continue;
    }
    for (const flag of event.flags.filter(isPickup)) {
      const name = typeName(flag);
      if (!name) {
        continue;
      }
      const types = days.get(date) ?? [];
      if (!types.includes(name)) {
        types.push(name);
      }
      days.set(date, types);
    }
  }
  return [...days.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([date, types]) => ({ date, types }));
}

/** The pickups of a place for READ_DAYS from `today`, texts in `language`. */
export async function readPickups(fetchImpl, { placeId, serviceId }, today, language) {
  const query = new URLSearchParams({
    after: today,
    before: addDays(today, READ_DAYS),
    hide: 'reminder_only',
    locale: API_LOCALES[language] ?? 'en',
  });
  let answer;
  try {
    answer = await getJson(
      fetchImpl,
      `${API}/places/${encodeURIComponent(placeId)}/services/${encodeURIComponent(serviceId)}/events?${query}`,
    );
  } catch (err) {
    // A place outside the zones of the service, or ids that do not exist.
    throw err instanceof HttpError && err.status === 404
      ? new Problem('notServed')
      : unavailable(err);
  }
  if (!Array.isArray(answer?.events)) {
    throw unavailable(new Error('no events in the answer'));
  }
  return parsePickups(answer, today);
}

/**
 * The place and service to read, from the configuration:
 * - the ids, when both are given;
 * - else the service of the area (or the service id given), and the place of
 *   the address in that area, or of the location of the house.
 * @param {object} options
 * @param {Function} options.fetch
 * @param {object} options.config normalized configuration
 * @param {() => Promise<{latitude:number, longitude:number}|null>} options.house
 * @returns {Promise<{ placeId: string, serviceId: string, name: string }>}
 */
export async function resolvePlace({ fetch: fetchImpl, config, house }) {
  if (config.placeId && config.serviceId) {
    return {
      placeId: config.placeId,
      serviceId: config.serviceId,
      name: config.address || config.area || 'ReCollect',
    };
  }
  if (config.address && !config.area) {
    throw new Problem('addressNeedsArea');
  }
  let serviceId = config.serviceId;
  if (!serviceId) {
    if (!config.area) {
      throw new Problem('noArea');
    }
    ({ serviceId } = await areaService(fetchImpl, config.area));
  }
  if (config.placeId) {
    return { placeId: config.placeId, serviceId, name: config.address || config.area };
  }
  if (config.address) {
    const found = await suggestAddresses(fetchImpl, config.area, config.address);
    // A service id given keeps the device: never another city's address.
    const match = config.serviceId
      ? found.find((entry) => entry.serviceId === serviceId)
      : (found.find((entry) => entry.serviceId === serviceId) ?? found[0]);
    if (!match) {
      throw new Problem('addressNotFound', { address: config.address });
    }
    return { placeId: match.placeId, serviceId: match.serviceId, name: match.name };
  }
  const located = await house();
  if (!located) {
    throw new Problem('noPlace');
  }
  const placeId = await lookupPlace(fetchImpl, located.latitude, located.longitude);
  return { placeId, serviceId, name: config.area || 'ReCollect' };
}
