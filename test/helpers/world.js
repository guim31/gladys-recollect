// -----------------------------------------------------------------------------
// A complete test world: the SDK's fake Gladys, a fake `fetch` serving the
// real answers of ReCollect (captured on 2026-12-14, test/fixtures/api), a
// manual clock, an in-memory /data, and the
// integration wired on top through registerHandlers. Nothing touches the
// network.
//
// The zone of Gladys is the one of Toronto: an offset that no tzdata version
// disputes in winter (British Columbia's move to permanent daylight time makes
// Vancouver -7 or -8 depending on the ICU of the Node version).
// -----------------------------------------------------------------------------

import { readFileSync } from 'node:fs';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { registerHandlers } from '../../src/app.js';

process.env.LOG_LEVEL ??= 'silent';

export const fixtureJson = (name) =>
  JSON.parse(readFileSync(new URL(`../fixtures/api/${name}`, import.meta.url), 'utf8'));

export const ZONE = 'America/Toronto';
export const MINUTE = 60 * 1000;
export const HOUR = 60 * MINUTE;

/** An instant given as a Toronto wall-clock time in winter (UTC-5): local('2026-12-16 19:00'). */
export const local = (text) => Date.parse(`${text.replace(' ', 'T')}:00-05:00`);

// Monday 2026-12-14, 10:00 in Toronto, the day of the capture.
export const FIXTURE_TIME = local('2026-12-14 10:00');

// Public places only: the city halls of Vancouver and Ottawa.
export const VANCOUVER = {
  area: 'Vancouver',
  address: '453 W 12th Ave',
  placeId: '891B8BEC-FDF2-11E1-AEB4-C8F8C365FF45',
  serviceId: '193',
};
export const OTTAWA = { placeId: 'BA13175E-5FC8-11ED-86F4-D15C39C89AC7', serviceId: '208' };
// The place ReCollect makes of the coordinates of Vancouver City Hall.
export const COORDINATES_PLACE = '96910148-F79E-11F1-9FA6-A3D2A4BDF5AD';
export const HOUSE = {
  id: 'h1',
  name: 'Maison',
  selector: 'maison',
  latitude: 49.2606,
  longitude: -123.114,
};

export const CONFIG = { area: 'Vancouver', address: '453 W 12th Ave' };

const API = '/api';
const eventsPath = (placeId, serviceId) => `${API}/places/${placeId}/services/${serviceId}/events`;

/** The routes of the fake API, by path (the query string is not part of the key). */
export function defaultRoutes() {
  return {
    [`${API}/areas/Vancouver/services/waste`]: fixtureJson('vancouver-service.json'),
    [`${API}/areas/Vancouver/services/waste/address-suggest`]:
      fixtureJson('vancouver-suggest.json'),
    [`${API}/lookup/49.2606,-123.1140.json`]: fixtureJson('lookup-place.json'),
    [eventsPath(VANCOUVER.placeId, VANCOUVER.serviceId)]: fixtureJson('vancouver-events.json'),
    [eventsPath(COORDINATES_PLACE, VANCOUVER.serviceId)]: fixtureJson('vancouver-events.json'),
    [eventsPath(OTTAWA.placeId, OTTAWA.serviceId)]: fixtureJson('ottawa-events-fr.json'),
  };
}

export const vancouverEvents = eventsPath(VANCOUVER.placeId, VANCOUVER.serviceId);

/**
 * A fake `fetch`: `routes[path]` is a JSON value, a status number, an Error
 * (network failure) or a function of the URL returning one of them. Every
 * call is recorded in `calls`, as a URL object.
 */
export function createFetch(overrides = {}) {
  const routes = { ...defaultRoutes(), ...overrides };
  const calls = [];
  const fetch = async (href) => {
    const url = new URL(href);
    calls.push(url);
    let route = routes[url.pathname];
    if (typeof route === 'function') {
      route = await route(url);
    }
    if (route instanceof Error) {
      throw route;
    }
    if (route === undefined) {
      return new Response('Not Found', { status: 404 });
    }
    if (typeof route === 'number') {
      return new Response('error', { status: route });
    }
    return new Response(JSON.stringify(route), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  };
  return { fetch, calls, routes };
}

/** A manual clock. */
export function createClock(start = FIXTURE_TIME) {
  const clock = {
    time: start,
    now: () => clock.time,
    advance(ms) {
      clock.time += ms;
    },
  };
  return clock;
}

/** An in-memory /data. */
export function createMemoryStore(files = {}) {
  return {
    files,
    load: (name) => (name in files ? structuredClone(files[name]) : null),
    save: (name, value) => {
      files[name] = structuredClone(value);
    },
  };
}

/**
 * @param {object} [options]
 * @param {object} [options.config] raw integration config
 * @param {object} [options.network] from createFetch
 * @param {Array} [options.devices] devices already created in Gladys
 * @param {Array} [options.houses] houses of Gladys, with their location
 * @param {boolean} [options.connect]
 */
export async function createWorld({
  config = CONFIG,
  network = createFetch(),
  devices = [],
  houses = [],
  connect = true,
  clock = createClock(),
  store = createMemoryStore(),
} = {}) {
  const gladys = createFakeGladys({ config, devices, houses });
  const app = registerHandlers(gladys, {
    fetch: network.fetch,
    timers: false,
    now: clock.now,
    zone: ZONE,
    store,
  });
  const world = { gladys, fake: gladys.fake, app, service: app.service, network, clock, store };
  if (connect) {
    await gladys.connect();
    await app.ready;
    await app.service.loading;
  }
  return world;
}

/** The device published in the Discover tab. */
export const discovered = (world) => world.fake.discoveredDevices[0];

/** Create the discovered device in Gladys, as the user would. */
export async function create(world) {
  const device = discovered(world);
  if (!device) {
    throw new Error('no discovered device');
  }
  await world.fake.deviceCreated(device);
  return device;
}

/** External id of one feature of a device. */
export const featureId = (device, key) =>
  device.features.find((feature) => feature.external_id.endsWith(`:${key}`))?.external_id;

/** Moves the clock on, one evaluation per minute (the integration's own clock). */
export async function minutes(world, count) {
  for (let i = 0; i < count; i += 1) {
    world.clock.advance(MINUTE);
    await world.service.tick();
  }
}

/** Sets the clock and evaluates once. */
export async function at(world, ms) {
  world.clock.time = ms;
  await world.service.tick();
}

/** Captures what the integration logs, at a level. */
export function captureLogs(t, level = 'info') {
  const previous = process.env.LOG_LEVEL;
  process.env.LOG_LEVEL = level;
  const lines = [];
  const record = (...args) => {
    const text = args.map((arg) => (arg instanceof Error ? arg.message : String(arg))).join(' ');
    const match = /^\[[^\]]+\] \[(\w+)\]/.exec(text);
    lines.push({ level: match ? match[1].toLowerCase() : 'raw', text });
  };
  t.mock.method(console, 'log', record);
  t.mock.method(console, 'error', record);
  t.after(() => {
    process.env.LOG_LEVEL = previous;
  });
  return lines;
}
