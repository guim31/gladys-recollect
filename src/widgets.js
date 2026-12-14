// -----------------------------------------------------------------------------
// Dashboard widget (manifest `widgets`, Gladys 5.1+).
//
// - collections: the next collection days, one status row each
//   ("Thu, Dec 17 · tomorrow" / "Garbage, Green Bin"), orange today and
//   tomorrow. A heading gives the name of the device in Gladys; the heading
//   and the countdown can be hidden, the number of rows chosen.
//
// Budget of the core: 8 components, 2 texts, 1 status of 10 rows.
// -----------------------------------------------------------------------------

import { WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { daysBetween, shortDate } from './clock.js';
import { clip, typesText } from './devices.js';
import { TEXT, say } from './messages.js';
import { WIDGET_KEY } from './service.js';

export const ROW_CHOICES = [3, 5, 10];
const DEFAULT_ROWS = 5;
const MAX_LABEL = 40;
// Rows change at midnight and after a read: the widget is refreshed then too.
const TTL_SECONDS = 300;

/** The `rows` setting as a number, 5 when absent or unknown. */
export function rowsOf(settings) {
  const rows = Number(settings?.rows);
  return ROW_CHOICES.includes(rows) ? rows : DEFAULT_ROWS;
}

const message = (text) => ({
  ttl_seconds: 60,
  components: [{ type: 'text', variant: 'body', text }],
});

async function collectionsContent(service, { settings, language }) {
  await service.firstReading();
  if (service.problem && !service.pickups) {
    return message(service.problem.text[language] ?? service.problem.text.en);
  }
  if (!service.pickups) {
    return message(say(TEXT, language, 'notRead'));
  }
  const today = service.today();
  const countdown = settings?.show_countdown !== false;
  const upcoming = service.upcoming();
  const components = [];
  if (settings?.show_title !== false) {
    // The name given in Gladys, when the device is added.
    const name =
      service.current()?.name ||
      say(TEXT, language, 'deviceName', { place: service.place?.name ?? 'ReCollect' });
    components.push({ type: 'text', variant: 'heading', text: clip(name, MAX_LABEL) });
  }
  if (upcoming.length === 0) {
    components.push({ type: 'text', variant: 'body', text: say(TEXT, language, 'none') });
    return { ttl_seconds: TTL_SECONDS, components };
  }
  const items = upcoming.slice(0, rowsOf(settings)).map((pickup) => {
    const days = daysBetween(today, pickup.date);
    let label = shortDate(pickup.date, language);
    if (countdown) {
      label += ` · ${service.whenText(days, language)}`;
    }
    return {
      label: clip(label, MAX_LABEL),
      value: clip(typesText(pickup.types), 40),
      color: days <= 1 ? WIDGET_COLORS.WARNING : WIDGET_COLORS.NEUTRAL,
    };
  });
  components.push({ type: 'status', items });
  return { ttl_seconds: TTL_SECONDS, components };
}

export const WIDGETS = {
  [WIDGET_KEY]: { get: collectionsContent },
};
