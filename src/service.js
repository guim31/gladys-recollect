// -----------------------------------------------------------------------------
// The integration at runtime: the place resolved from the configuration, the
// collections read from ReCollect, the device offered in the Discover tab, its
// states, and the "collection tomorrow" scene trigger.
//
// Two paces:
// - ReCollect is read every few hours (`refresh_hours`, one request; the place
//   is resolved once, two more requests at most), an hour later after a
//   failure;
// - every minute, the days left and the reminder are computed from the
//   collections kept, without any request.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { addDays, localTime, longDate, shortDate } from './clock.js';
import { DEFAULT_CONFIG, LANGUAGES, normalizeConfig, placeSignature } from './config.js';
import { DEVICE_TYPE, buildDevice, deviceStates, idsOf, nextPickup, typesText } from './devices.js';
import { ActionFailure, createFailureLog } from './failures.js';
import { REPORTS, TEXT, lines, render, say } from './messages.js';
import { Problem, READ_DAYS, readPickups, resolvePlace, suggestAddresses } from './recollect.js';

const logger = createLogger({ name: 'recollect' });

// Unchanged states (a collection a week away) are sent again this often, or
// the dashboard shows "no recent value" after 48 hours.
export const HEARTBEAT_MS = 6 * 3600 * 1000;
export const TICK_MS = 60 * 1000;
export const HOUR_MS = 3600 * 1000;
// A failed read is tried again sooner.
export const RETRY_MS = HOUR_MS;
export const STATE_FILE = 'state.json';
export const REPORT_ROWS = 5;

export const TRIGGERS = { COLLECTION_TOMORROW: 'collection_tomorrow' };
export const WIDGET_KEY = 'collections';

/** The same text in every language, from a function of the language. */
const perLanguage = (fn) =>
  Object.fromEntries(LANGUAGES.map((language) => [language, fn(language)]));

export class WasteCollection {
  /**
   * @param {object} options
   * @param {object} options.gladys GladysIntegration (or the SDK's fake)
   * @param {typeof fetch} [options.fetch]
   * @param {() => number} [options.now]
   * @param {string} [options.zone] time zone of "today" (default: TZ of the process)
   * @param {object} [options.store] from src/store.js (null: nothing kept)
   * @param {boolean} [options.timers] false in the tests: they call refresh() and tick()
   */
  constructor({
    gladys,
    fetch = globalThis.fetch,
    now = Date.now,
    zone,
    store = null,
    timers = true,
  }) {
    this.gladys = gladys;
    this.fetch = fetch;
    this.now = now;
    this.zone = zone;
    this.store = store;
    this.useTimers = timers;
    this.config = normalizeConfig(DEFAULT_CONFIG);
    this.place = null; // { placeId, serviceId, name }
    this.pickups = null; // [{ date, types }], null until read
    this.okAt = null;
    this.problem = null;
    this.connected = null;
    this.reminded = null; // date of the last collection reminded
    this.shown = null; // what the widget shows, to refresh it on a change
    this.failures = createFailureLog(logger);
    this.discoveredSignature = null;
    this.refreshTimer = null;
    this.tickTimer = null;
    this.stopped = false;
    this.refreshing = null;
    this.loading = Promise.resolve();
  }

  // --- lifecycle --------------------------------------------------------------

  async start(config) {
    this.config = config;
    this.reminded = this.store?.load(STATE_FILE)?.reminded ?? null;
    logger.info(
      `Started: refresh every ${config.refreshHours} h, reminder at ${config.reminderHour}:00`,
    );
    this.scheduleTicks();
    // The first reading in the background: the widget and the actions wait for it.
    this.loading = this.refresh({ discover: true });
  }

  /** Gladys restarted: everything again, the states included. */
  async resync(config) {
    await this.reconfigure(config);
    this.gladys.forgetPublishedStates?.();
    await this.tick();
  }

  async reconfigure(config) {
    const before = this.config;
    this.config = config;
    if (placeSignature(config) !== placeSignature(before)) {
      this.place = null;
      this.pickups = null;
    }
    if (config.language !== before.language) {
      // The texts follow the language, the waste names too: read again.
      this.gladys.forgetPublishedStates?.();
      this.pickups = null;
    }
    this.loading = this.refresh({ discover: true });
    await this.loading;
  }

  async stop() {
    this.stopped = true;
    clearTimeout(this.refreshTimer);
    clearTimeout(this.tickTimer);
    await this.refreshing;
  }

  /** The next read: `refresh_hours` later, or an hour after a failure. */
  scheduleRefresh() {
    if (!this.useTimers || this.stopped) {
      return;
    }
    clearTimeout(this.refreshTimer);
    const delay = this.problem ? RETRY_MS : this.config.refreshHours * HOUR_MS;
    this.refreshTimer = setTimeout(() => this.refresh(), delay);
    this.refreshTimer.unref?.();
  }

  /** The clock: one evaluation a few seconds after every minute. */
  scheduleTicks() {
    if (!this.useTimers || this.stopped) {
      return;
    }
    const delay = TICK_MS - (this.now() % TICK_MS) + 2000;
    this.tickTimer = setTimeout(async () => {
      try {
        await this.tick();
      } catch (err) {
        // Never let one bad evaluation stop the clock.
        this.failures.failed('tick', `Evaluation failed: ${err.message}`);
      } finally {
        this.scheduleTicks();
      }
    }, delay);
    this.tickTimer.unref?.();
  }

  /** Waits for the reading in progress (at most `ms`), for a widget or an action asked at start. */
  async firstReading(ms = 15000) {
    let timer;
    await Promise.race([
      this.loading,
      new Promise((resolve) => {
        timer = setTimeout(resolve, ms);
      }),
    ]);
    clearTimeout(timer);
  }

  today() {
    return localTime(this.now(), this.zone).date;
  }

  // --- devices ----------------------------------------------------------------

  /** The collection devices added to Gladys: `{ deviceId, serviceId, name }[]`. */
  watched() {
    const marker = `:${DEVICE_TYPE}:`;
    return (this.gladys.devices ?? [])
      .map((device) => {
        const id = String(device?.external_id ?? '');
        const param = device?.params?.find?.((p) => p.name === 'service_id')?.value;
        const serviceId = param
          ? String(param)
          : id.includes(marker)
            ? id.slice(id.lastIndexOf(marker) + marker.length)
            : null;
        return { deviceId: id, serviceId, name: device?.name };
      })
      .filter((entry) => entry.serviceId);
  }

  /** The device of the current place, if added to Gladys. */
  current() {
    if (!this.place) {
      return null;
    }
    const id = idsOf(this.gladys, this.place.serviceId).device;
    return this.watched().find((entry) => entry.deviceId === id) ?? null;
  }

  refreshWidget() {
    this.gladys.requestWidgetRefresh?.(WIDGET_KEY)?.catch?.(() => {});
  }

  /** A device was just added in Gladys: its states, all of them, now. */
  async onDeviceCreated() {
    this.gladys.forgetPublishedStates?.();
    await this.tick();
    this.refreshWidget();
  }

  async publishDiscovered({ force = false } = {}) {
    const devices = this.place ? [buildDevice(this.gladys, this.place, this.config.language)] : [];
    const signature = JSON.stringify(devices);
    if (!force && signature === this.discoveredSignature) {
      return;
    }
    try {
      await this.gladys.publishDiscoveredDevices(devices);
      this.discoveredSignature = signature;
      this.failures.succeeded('discovery', 'Discovered device published again');
    } catch (err) {
      this.failures.failed('discovery', `Cannot publish the discovered device: ${err.message}`);
    }
  }

  async publish(states) {
    if (states.length === 0) {
      return;
    }
    try {
      await this.gladys.publishChangedStates(states, { heartbeat: HEARTBEAT_MS });
      this.failures.succeeded('publish', 'States published again');
    } catch (err) {
      // Gladys restarting: said once, the next tick sends them again.
      this.failures.failed('publish', `Cannot publish ${states.length} state(s): ${err.message}`);
    }
  }

  async setConnected(connected) {
    const key = connected ? 'ok' : this.problem?.message;
    if (key === this.connected) {
      return;
    }
    try {
      if (connected) {
        await this.gladys.setConnectionStatus(true);
      } else {
        // The multi-language object, never a string (400 on Gladys 5.2+).
        await this.gladys.setConnectionStatus(false, this.problem.text);
      }
      this.connected = key;
    } catch (err) {
      logger.debug(`Cannot set the connection status: ${err.message}`);
    }
  }

  // --- reading ReCollect ---------------------------------------------------------

  /** One read; concurrent calls share it. */
  refresh({ discover = false } = {}) {
    if (!this.refreshing) {
      this.refreshing = this.read(discover)
        .catch((err) => logger.warn(`Refresh failed: ${err.message}`))
        .finally(() => {
          this.refreshing = null;
          this.scheduleRefresh();
        });
      return this.refreshing;
    }
    // A discovery asked during a read (configuration just changed) reads again
    // right after it: the running one may use the former settings.
    return discover ? this.refreshing.then(() => this.refresh({ discover })) : this.refreshing;
  }

  /** The first located house of Gladys, or null. */
  async house() {
    try {
      const houses = await this.gladys.getHouses();
      const located = (houses ?? []).find(
        (h) => Number.isFinite(h?.latitude) && Number.isFinite(h?.longitude),
      );
      return located ? { latitude: located.latitude, longitude: located.longitude } : null;
    } catch (err) {
      logger.warn(`Cannot read the location of the house: ${err.message}`);
      return null;
    }
  }

  async read(forceDiscovery) {
    const today = this.today();
    try {
      if (!this.place) {
        const signature = placeSignature(this.config);
        const place = await resolvePlace({
          fetch: this.fetch,
          config: this.config,
          house: () => this.house(),
        });
        if (placeSignature(this.config) !== signature) {
          // The configuration changed meanwhile: a read with it is queued.
          return;
        }
        this.place = place;
        logger.info(`Place found: service ${this.place.serviceId}`);
      }
      this.pickups = await readPickups(this.fetch, this.place, today, this.config.language);
      this.okAt = this.now();
      logger.debug(`${this.pickups.length} collection day(s) read`);
      if (this.problem) {
        logger.info('ReCollect read again');
      }
      this.problem = null;
      await this.setConnected(true);
    } catch (err) {
      const problem =
        err instanceof Problem ? err : new Problem('unavailable', { error: err.message });
      if (problem.message !== this.problem?.message) {
        logger.warn(problem.logText);
      }
      this.problem = problem;
      if (problem.code === 'notServed') {
        // The house may have moved, the area been renamed: resolve again next
        // time, and show the problem rather than collections of another place.
        this.place = null;
        this.pickups = null;
      }
      await this.setConnected(false);
    }
    await this.publishDiscovered({ force: forceDiscovery });
    await this.tick();
  }

  // --- the clock ----------------------------------------------------------------

  /** One evaluation: states of the device, reminder, widget. */
  async tick() {
    const { date: today, hour } = localTime(this.now(), this.zone);
    if (!this.pickups || !this.place) {
      return;
    }
    const device = this.current();
    if (device) {
      await this.publish(
        deviceStates(this.gladys, this.place.serviceId, this.pickups, today, this.config.language),
      );
    }
    await this.remind(today, hour);
    const shown = JSON.stringify([today, this.pickups]);
    if (shown !== this.shown) {
      if (this.shown !== null) {
        this.refreshWidget();
      }
      this.shown = shown;
    }
  }

  /** "collection_tomorrow", once per collection, from the reminder hour of the day before. */
  async remind(today, hour) {
    const tomorrow = addDays(today, 1);
    const pickup = this.pickups.find((entry) => entry.date === tomorrow);
    if (!pickup || hour < this.config.reminderHour || this.reminded === tomorrow) {
      return;
    }
    const language = this.config.language;
    const types = typesText(pickup.types);
    const data = {
      device: idsOf(this.gladys, this.place.serviceId).device,
      date: tomorrow,
      types,
      sentence: say(TEXT, language, 'reminder', { types }),
    };
    try {
      await this.gladys.publishSceneEvent(TRIGGERS.COLLECTION_TOMORROW, data);
      this.reminded = tomorrow;
      this.store?.save(STATE_FILE, { reminded: tomorrow });
      logger.info(`Reminder fired for the collection of ${tomorrow}`);
      this.failures.succeeded('fire', 'Scene trigger fired again');
    } catch (err) {
      // Tried again at the next minute.
      this.failures.failed('fire', `Cannot fire the reminder: ${err.message}`);
    }
  }

  // --- texts ------------------------------------------------------------------

  /** "today", "tomorrow", "in 3 days". */
  whenText(daysLeft, language) {
    if (daysLeft === 0) {
      return say(TEXT, language, 'today');
    }
    if (daysLeft === 1) {
      return say(TEXT, language, 'tomorrow');
    }
    return say(TEXT, language, 'inDays', { count: daysLeft });
  }

  /** The next collection as a sentence, for a message or a speaker. */
  sentence(language) {
    const next = nextPickup(this.pickups, this.today());
    if (!next) {
      return say(TEXT, language, 'sentenceNone', { days: READ_DAYS });
    }
    return say(TEXT, language, 'sentence', {
      when: this.whenText(next.daysLeft, language),
      date: longDate(next.date, language),
      types: typesText(next.types),
    });
  }

  /** The upcoming collections, from today. */
  upcoming() {
    const today = this.today();
    return (this.pickups ?? []).filter((pickup) => pickup.date >= today);
  }

  // --- configuration actions ------------------------------------------------------

  /** "Test the configuration": read now, say the place and the next collections. */
  async status() {
    await this.refresh();
    if (this.problem) {
      throw new ActionFailure(this.problem.text);
    }
    const rows = this.upcoming().slice(0, REPORT_ROWS);
    return lines(
      render(REPORTS, 'place', { name: this.place?.name ?? 'ReCollect' }),
      ...(this.place ? [render(REPORTS, 'ids', this.place)] : []),
      rows.length > 0
        ? render(REPORTS, 'next', { count: rows.length })
        : render(REPORTS, 'none', { days: READ_DAYS }),
      ...rows.map((row) =>
        perLanguage((language) =>
          say(REPORTS, language, 'row', {
            date: shortDate(row.date, language),
            types: typesText(row.types),
          }),
        ),
      ),
    );
  }

  /** "Find my place": the addresses of an area matching a text, with their ids. */
  async findPlace(fields = {}) {
    const area = String(fields.area ?? '').trim() || this.config.area;
    const address = String(fields.address ?? '').trim() || this.config.address;
    try {
      if (!area) {
        throw new Problem(address ? 'addressNeedsArea' : 'noArea');
      }
      if (!address) {
        throw new Problem('noPlace');
      }
      const found = await suggestAddresses(this.fetch, area, address);
      if (found.length === 0) {
        throw new Problem('addressNotFound', { address });
      }
      return lines(
        render(REPORTS, 'found', { count: found.length }),
        ...found.map((entry) => render(REPORTS, 'match', entry)),
        render(REPORTS, 'copy'),
      );
    } catch (err) {
      if (err instanceof Problem) {
        throw new ActionFailure(err.text);
      }
      throw err;
    }
  }
}
