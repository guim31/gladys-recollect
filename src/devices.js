// -----------------------------------------------------------------------------
// The Gladys device of a collection place and its states:
//
//   next_date    text/text         next collection day ("jeudi 17 décembre")
//   days_left    duration/integer  days until it (0 = today), in days
//   next_types   text/text         what is collected that day ("Garbage, Green Bin")
//
// Read-only, no polling: the integration reads ReCollect every few hours and
// recomputes the days every minute on its own timer (src/service.js).
//
// The device is keyed on the ReCollect service (the city), not on the place:
// moving the address within the city keeps the device, its history and the
// scenes that use it.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES as C,
  DEVICE_FEATURE_TYPES as T,
  DEVICE_FEATURE_UNITS as U,
} from '@gladysassistant/integration-sdk';
import { daysBetween, longDate } from './clock.js';
import { NAMES, TEXT, say } from './messages.js';

export const DEVICE_TYPE = 'service';
export const FEATURE_KEYS = ['next_date', 'days_left', 'next_types'];
export const MAX_DAYS = 366;
export const MAX_TEXT = 500;

/** Shortens a text to `max` characters, with an ellipsis. */
export function clip(text, max) {
  const value = String(text ?? '');
  return value.length <= max ? value : `${value.slice(0, max - 1).trimEnd()}…`;
}

export const idsOf = (gladys, serviceId) => gladys.externalIds(DEVICE_TYPE, String(serviceId));

/**
 * The device of a place.
 * @param {object} gladys
 * @param {{ placeId: string, serviceId: string, name: string }} place
 * @param {string} language
 */
export function buildDevice(gladys, place, language) {
  const ids = idsOf(gladys, place.serviceId);
  const names = NAMES[language] ?? NAMES.en;
  const text = { category: C.TEXT, type: T.TEXT.TEXT, min: 0, max: 0 };
  const days = {
    category: C.DURATION,
    type: T.DURATION.INTEGER,
    unit: U.DAYS,
    min: 0,
    max: MAX_DAYS,
  };
  return {
    name: clip(say(TEXT, language, 'deviceName', { place: place.name }), 100),
    external_id: ids.device,
    should_poll: false,
    params: [
      { name: 'place_id', value: place.placeId },
      { name: 'service_id', value: place.serviceId },
    ],
    features: FEATURE_KEYS.map((key) => ({
      name: names[key],
      external_id: ids.feature(key),
      ...(key === 'days_left' ? days : text),
      read_only: true,
      has_feedback: false,
    })),
  };
}

/** The next pickup from `today` on, with its days left, or null. */
export function nextPickup(pickups, today) {
  const next = (pickups ?? []).find((pickup) => pickup.date >= today);
  return next ? { ...next, daysLeft: daysBetween(today, next.date) } : null;
}

/** "Garbage, Green Bin". */
export const typesText = (types) => types.join(', ');

/**
 * The states of the device: no day count without a next collection, texts
 * never empty.
 */
export function deviceStates(gladys, serviceId, pickups, today, language) {
  const ids = idsOf(gladys, serviceId);
  const next = nextPickup(pickups, today);
  if (!next) {
    const none = say(TEXT, language, 'none');
    return [
      { device_feature_external_id: ids.feature('next_date'), text: none },
      { device_feature_external_id: ids.feature('next_types'), text: none },
    ];
  }
  return [
    { device_feature_external_id: ids.feature('next_date'), text: longDate(next.date, language) },
    {
      device_feature_external_id: ids.feature('days_left'),
      state: Math.min(next.daysLeft, MAX_DAYS),
    },
    {
      device_feature_external_id: ids.feature('next_types'),
      text: clip(typesText(next.types), MAX_TEXT),
    },
  ];
}
