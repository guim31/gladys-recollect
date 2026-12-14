// -----------------------------------------------------------------------------
// What the integration writes to `docker logs`: at info, only the lifecycle
// (the start, the place found, ReCollect lost and back, a reminder fired),
// never one line per reading nor per minute; a failure that repeats at every
// read is logged once, plus one line when it is over.
// -----------------------------------------------------------------------------

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { captureLogs, create, createWorld, minutes, vancouverEvents } from './helpers/world.js';

const strip = (line) => line.text.replace(/^\[[^\]]+\] /, '');

test('the start: two info lines, no address nor id of the place', async (t) => {
  const lines = captureLogs(t, 'info');
  const world = await createWorld();
  t.after(() => world.app.stop());
  assert.deepEqual(lines.map(strip), [
    '[INFO] [recollect] Started: refresh every 6 h, reminder at 19:00',
    '[INFO] [recollect] Place found: service 193',
  ]);
});

test('a normal day writes nothing at info, one line per read at debug', async (t) => {
  const world = await createWorld();
  t.after(() => world.app.stop());
  await create(world);
  const lines = captureLogs(t, 'info');
  await minutes(world, 300);
  await world.service.refresh();
  assert.deepEqual(lines, []);
  const debug = captureLogs(t, 'debug');
  await world.service.refresh();
  assert.deepEqual(debug.map(strip), ['[DEBUG] [recollect] 5 collection day(s) read']);
});

test('ReCollect down at every read: one warning, then one line at recovery', async (t) => {
  const world = await createWorld();
  t.after(() => world.app.stop());
  await create(world);
  const saved = world.network.routes[vancouverEvents];
  const lines = captureLogs(t, 'info');
  world.network.routes[vancouverEvents] = new TypeError('fetch failed');
  for (let i = 0; i < 4; i += 1) {
    await world.service.refresh();
  }
  world.network.routes[vancouverEvents] = saved;
  await world.service.refresh();
  assert.deepEqual(lines.map(strip), [
    '[WARN] [recollect] ReCollect cannot be reached (fetch failed).',
    '[INFO] [recollect] ReCollect read again',
  ]);
});
