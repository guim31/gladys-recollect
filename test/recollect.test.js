// -----------------------------------------------------------------------------
// The ReCollect client, on the real answers captured on 2026-12-14
// (test/fixtures/api): the pickups kept, the requests sent, and how the place
// is resolved from the configuration.
// -----------------------------------------------------------------------------

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig } from '../src/config.js';
import { Problem, parsePickups, readPickups, resolvePlace } from '../src/recollect.js';
import {
  COORDINATES_PLACE,
  HOUSE,
  OTTAWA,
  VANCOUVER,
  createFetch,
  fixtureJson,
  vancouverEvents,
} from './helpers/world.js';

const resolve = (config, network = createFetch(), house = null) =>
  resolvePlace({ fetch: network.fetch, config: normalizeConfig(config), house: async () => house });

test('Vancouver: the pickups by day, without holidays nor drop-off days', () => {
  const pickups = parsePickups(fixtureJson('vancouver-events.json'), '2026-12-14');
  assert.deepEqual(pickups, [
    { date: '2026-12-17', types: ['Green Bin'] },
    { date: '2026-12-24', types: ['Garbage', 'Green Bin'] },
    {
      date: '2027-01-11',
      types: ['Start of Christmas Tree Collection', 'Garbage', 'Green Bin'],
    },
    { date: '2027-01-25', types: ['Garbage', 'Green Bin'] },
    { date: '2027-02-08', types: ['Garbage', 'Green Bin'] },
  ]);
});

test('the days before today are dropped', () => {
  const pickups = parsePickups(fixtureJson('vancouver-events.json'), '2026-12-25');
  assert.equal(pickups[0].date, '2027-01-11');
});

test('Ottawa in French: the names the city gives, today included', () => {
  const pickups = parsePickups(fixtureJson('ottawa-events-fr.json'), '2026-12-14');
  assert.deepEqual(pickups[0], {
    date: '2026-12-14',
    types: ['Bac noir', 'Bac vert', 'Résidus de jardinage'],
  });
  assert.deepEqual(pickups[1].types, ['Bac bleu', 'Déchets', 'Bac vert', 'Résidus de jardinage']);
  assert.ok(!pickups.some((pickup) => pickup.date === '2026-12-25'));
});

test('a type the city left untranslated: its code made readable', () => {
  const answer = fixtureJson('vancouver-events.json');
  for (const event of answer.events) {
    for (const flag of event.flags ?? []) {
      if (flag.name === 'Christmas_tree_and_leaf_collection') {
        flag.subject = null;
      }
    }
  }
  const pickups = parsePickups(answer, '2027-01-01');
  assert.deepEqual(pickups[0].types, [
    'Christmas tree and leaf collection',
    'Garbage',
    'Green Bin',
  ]);
});

test('a malformed answer keeps nothing, never throws', () => {
  assert.deepEqual(parsePickups(null, '2026-12-14'), []);
  assert.deepEqual(parsePickups({ events: [{ day: 'x', flags: [] }, {}] }, '2026-12-14'), []);
});

test('the events request: two months from today, reminders hidden, in the language', async () => {
  const network = createFetch();
  await readPickups(network.fetch, VANCOUVER, '2026-12-14', 'es');
  const [url] = network.calls;
  assert.equal(url.pathname, vancouverEvents);
  assert.equal(url.searchParams.get('after'), '2026-12-14');
  assert.equal(url.searchParams.get('before'), '2027-02-12');
  assert.equal(url.searchParams.get('hide'), 'reminder_only');
  assert.equal(url.searchParams.get('locale'), 'es');
});

test('a place outside the service (404) and ReCollect down are two different problems', async () => {
  const outside = createFetch({ [vancouverEvents]: 404 });
  await assert.rejects(readPickups(outside.fetch, VANCOUVER, '2026-12-14', 'en'), {
    code: 'notServed',
  });
  const down = createFetch({ [vancouverEvents]: new TypeError('fetch failed') });
  await assert.rejects(readPickups(down.fetch, VANCOUVER, '2026-12-14', 'en'), (err) => {
    assert.ok(err instanceof Problem);
    assert.equal(err.code, 'unavailable');
    assert.match(err.text.fr, /ReCollect est injoignable \(fetch failed\)/);
    return true;
  });
  const broken = createFetch({ [vancouverEvents]: { zones: {} } });
  await assert.rejects(readPickups(broken.fetch, VANCOUVER, '2026-12-14', 'en'), {
    code: 'unavailable',
  });
});

test('both ids given: no request to resolve the place', async () => {
  const network = createFetch();
  const place = await resolve(
    { place_id: OTTAWA.placeId.toLowerCase(), service_id: '208' },
    network,
  );
  assert.deepEqual(place, { placeId: OTTAWA.placeId, serviceId: '208', name: 'ReCollect' });
  assert.equal(network.calls.length, 0);
});

test('area and address: the service of the area, then the first matching address', async () => {
  const place = await resolve({ area: 'Vancouver', address: '453 W 12th' });
  assert.deepEqual(place, {
    placeId: VANCOUVER.placeId,
    serviceId: '193',
    name: '453 W 12th Ave, Vancouver',
  });
});

test('area without address: the place of the coordinates of the house', async () => {
  const network = createFetch();
  const place = await resolve({ area: 'Vancouver' }, network, HOUSE);
  assert.deepEqual(place, { placeId: COORDINATES_PLACE, serviceId: '193', name: 'Vancouver' });
  assert.equal(network.calls.at(-1).pathname, '/api/lookup/49.2606,-123.1140.json');
});

test('the configuration problems, each with its message', async () => {
  await assert.rejects(resolve({}), { code: 'noArea' });
  await assert.rejects(resolve({ address: '453 W 12th' }), { code: 'addressNeedsArea' });
  await assert.rejects(resolve({ area: 'Vancouver' }), { code: 'noPlace' });
  await assert.rejects(resolve({ area: 'Atlantis', address: '1 Main St' }), (err) => {
    assert.equal(err.code, 'areaNotFound');
    assert.match(err.text.en, /"Atlantis"/);
    return true;
  });
  const empty = createFetch({ '/api/areas/Vancouver/services/waste/address-suggest': [] });
  await assert.rejects(resolve({ area: 'Vancouver', address: '99999 Nowhere' }, empty), {
    code: 'addressNotFound',
  });
});

test('ids that are not ReCollect ids never reach a URL', () => {
  const config = normalizeConfig({ place_id: '../../admin', service_id: '193; rm' });
  assert.equal(config.placeId, '');
  assert.equal(config.serviceId, '');
});

test('a service ID given: never the address of another service', async () => {
  await assert.rejects(resolve({ area: 'Vancouver', address: '453 W 12th', service_id: '208' }), {
    code: 'addressNotFound',
  });
});

test('the log text of a problem never holds the address nor the area', async () => {
  const empty = createFetch({ '/api/areas/Vancouver/services/waste/address-suggest': [] });
  await assert.rejects(resolve({ area: 'Vancouver', address: '12 Secret Lane' }, empty), (err) => {
    assert.equal(err.logText, 'Configuration problem: addressNotFound');
    return true;
  });
});
