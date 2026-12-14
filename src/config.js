// -----------------------------------------------------------------------------
// Integration configuration: defaults (they mirror the `default` values of the
// manifest `config_schema`, see test/manifest.test.js) and normalization, so
// the rest of the code never deals with strings, blanks or `undefined`.
// -----------------------------------------------------------------------------

export const LANGUAGES = ['en', 'fr', 'de', 'es'];
export const REFRESH_HOURS = { min: 1, max: 24 };
export const REMINDER_HOUR = { min: 0, max: 23 };

export const DEFAULT_CONFIG = {
  area: '',
  address: '',
  place_id: '',
  service_id: '',
  language: 'fr',
  refresh_hours: 6,
  reminder_hour: 19,
};

// What ReCollect ids look like: a place is a UUID, a service a number. Anything
// else is dropped rather than put into a URL path.
const PLACE_ID = /^[0-9A-Fa-f]{8}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{12}$/;
const SERVICE_ID = /^\d{1,9}$/;

/** An integer within its bounds, the default for a blank or a non-number. */
function integerOf(value, { min, max }, fallback) {
  const text = String(value ?? '').trim();
  const number = Number(text.replace(',', '.'));
  if (text === '' || !Number.isFinite(number)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, Math.round(number)));
}

const textOf = (value, max = 200) =>
  String(value ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);

/** The place id in the case ReCollect uses, or '' when it is not one. */
export function placeIdOf(value) {
  const text = textOf(value, 64);
  return PLACE_ID.test(text) ? text.toUpperCase() : '';
}

/** The service id as digits, or '' when it is not one. */
export function serviceIdOf(value) {
  const text = textOf(value, 16);
  return SERVICE_ID.test(text) ? String(Number(text)) : '';
}

/**
 * @param {Record<string, unknown>} raw the configuration returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const source = raw && typeof raw === 'object' ? raw : {};
  return {
    area: textOf(source.area, 100),
    address: textOf(source.address),
    placeId: placeIdOf(source.place_id),
    serviceId: serviceIdOf(source.service_id),
    language: LANGUAGES.includes(source.language) ? source.language : DEFAULT_CONFIG.language,
    refreshHours: integerOf(source.refresh_hours, REFRESH_HOURS, DEFAULT_CONFIG.refresh_hours),
    reminderHour: integerOf(source.reminder_hour, REMINDER_HOUR, DEFAULT_CONFIG.reminder_hour),
  };
}

/** What decides the place read: a change of it means resolving again. */
export const placeSignature = (config) =>
  JSON.stringify([config.area, config.address, config.placeId, config.serviceId]);
