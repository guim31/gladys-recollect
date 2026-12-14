// -----------------------------------------------------------------------------
// The integration end to end, against the SDK's fake Gladys and the real
// answers of ReCollect: the device, its states through the days, the
// "collection tomorrow" reminder, the connection status, the configuration
// actions, the scene action and the widget.
// -----------------------------------------------------------------------------

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { HEARTBEAT_MS, STATE_FILE } from '../src/service.js';
import {
  CONFIG,
  HOUR,
  HOUSE,
  OTTAWA,
  at,
  create,
  createClock,
  createFetch,
  createMemoryStore,
  createWorld,
  featureId,
  local,
  minutes,
  vancouverEvents,
} from './helpers/world.js';

test('one device for the place, offered in the Discover tab, no polling', async (t) => {
  const world = await createWorld();
  t.after(() => world.app.stop());
  const [device] = world.fake.discoveredDevices;
  assert.equal(world.fake.discoveredDevices.length, 1);
  assert.equal(device.name, 'Collecte des déchets – 453 W 12th Ave, Vancouver');
  assert.equal(device.should_poll, false);
  assert.equal(device.poll_frequency, undefined);
  assert.deepEqual(
    device.features.map((feature) => feature.name),
    ['Prochaine collecte', 'Jours avant la collecte', 'Déchets du prochain passage'],
  );
});

test('the states, all of them, as soon as the device is added', async (t) => {
  const world = await createWorld();
  t.after(() => world.app.stop());
  const device = await create(world);
  assert.equal(world.fake.lastState(featureId(device, 'next_date')), 'jeudi 17 décembre');
  assert.equal(world.fake.lastState(featureId(device, 'days_left')), 3);
  assert.equal(world.fake.lastState(featureId(device, 'next_types')), 'Green Bin');
  assert.deepEqual(world.fake.widgetRefreshes.at(-1), 'collections');
});

test('the days left go down at midnight, then the next collection takes over', async (t) => {
  const world = await createWorld();
  t.after(() => world.app.stop());
  const device = await create(world);
  const days = () => world.fake.lastState(featureId(device, 'days_left'));
  await at(world, local('2026-12-16 23:59'));
  assert.equal(days(), 1);
  await minutes(world, 1);
  assert.equal(days(), 0);
  await at(world, local('2026-12-18 00:01'));
  assert.equal(days(), 6);
  assert.equal(world.fake.lastState(featureId(device, 'next_types')), 'Garbage, Green Bin');
  assert.equal(world.fake.lastState(featureId(device, 'next_date')), 'jeudi 24 décembre');
});

test('a normal minute publishes nothing new, with a heartbeat for the unchanged values', async (t) => {
  const world = await createWorld();
  t.after(() => world.app.stop());
  await create(world);
  const publish = t.mock.method(world.gladys, 'publishChangedStates');
  const before = world.fake.states.length;
  await minutes(world, 30);
  assert.equal(world.fake.states.length, before);
  assert.equal(publish.mock.calls.length, 30);
  assert.deepEqual(publish.mock.calls[0].arguments[1], { heartbeat: HEARTBEAT_MS });
});

test('collection tomorrow: fired once at the reminder hour of the day before', async (t) => {
  const world = await createWorld();
  t.after(() => world.app.stop());
  await at(world, local('2026-12-16 18:59'));
  assert.deepEqual(world.fake.sceneEvents, []);
  await minutes(world, 1);
  assert.deepEqual(world.fake.sceneEvents, [
    {
      key: 'collection_tomorrow',
      data: {
        device: 'ext:test-integration:service:193',
        date: '2026-12-17',
        types: 'Green Bin',
        sentence: 'Collecte des déchets demain : Green Bin.',
      },
    },
  ]);
  await minutes(world, 120);
  assert.equal(world.fake.sceneEvents.length, 1);
  assert.deepEqual(world.store.files[STATE_FILE], { reminded: '2026-12-17' });
  // No collection on the 18th: nothing the evening of the 17th.
  await at(world, local('2026-12-17 20:00'));
  assert.equal(world.fake.sceneEvents.length, 1);
  await at(world, local('2026-12-23 19:00'));
  assert.equal(world.fake.sceneEvents.length, 2);
  assert.equal(world.fake.sceneEvents[1].data.types, 'Garbage, Green Bin');
});

test('a restart in the evening does not remind the same collection twice', async (t) => {
  const store = createMemoryStore({ [STATE_FILE]: { reminded: '2026-12-17' } });
  const world = await createWorld({ store, clock: createClock(local('2026-12-16 21:00')) });
  t.after(() => world.app.stop());
  await minutes(world, 5);
  assert.deepEqual(world.fake.sceneEvents, []);
});

test('started after the reminder hour, the evening before: reminded at once', async (t) => {
  const world = await createWorld({ clock: createClock(local('2026-12-16 22:30')) });
  t.after(() => world.app.stop());
  assert.equal(world.fake.sceneEvents.length, 1);
});

test('the reminder hour follows the configuration', async (t) => {
  const world = await createWorld({ config: { ...CONFIG, reminder_hour: 7 } });
  t.after(() => world.app.stop());
  await at(world, local('2026-12-16 06:59'));
  assert.equal(world.fake.sceneEvents.length, 0);
  await minutes(world, 1);
  assert.equal(world.fake.sceneEvents.length, 1);
});

test('the location of the house, when no address is given', async (t) => {
  const world = await createWorld({ config: { area: 'Vancouver' }, houses: [HOUSE] });
  t.after(() => world.app.stop());
  assert.equal(world.fake.discoveredDevices[0].name, 'Collecte des déchets – Vancouver');
  assert.deepEqual(world.fake.connectionStatus, { connected: true });
});

test('a configuration problem: the status says it in the four languages', async (t) => {
  const world = await createWorld({ config: { area: 'Vancouver' } });
  t.after(() => world.app.stop());
  assert.deepEqual(world.fake.discoveredDevices, []);
  const status = world.fake.connectionStatus;
  assert.equal(status.connected, false);
  assert.deepEqual(Object.keys(status.message).sort(), ['de', 'en', 'es', 'fr']);
  assert.match(status.message.fr, /localisez votre maison/);
});

test('ReCollect down: the last collections are kept, said once, back at recovery', async (t) => {
  const world = await createWorld();
  t.after(() => world.app.stop());
  const device = await create(world);
  const saved = world.network.routes[vancouverEvents];
  world.network.routes[vancouverEvents] = new TypeError('fetch failed');
  await world.service.refresh();
  await world.service.refresh();
  assert.equal(world.fake.connectionStatus.connected, false);
  assert.equal(world.fake.connectionStatuses.filter((s) => !s.connected).length, 1);
  await at(world, local('2026-12-15 10:00'));
  assert.equal(world.fake.lastState(featureId(device, 'days_left')), 2);
  world.network.routes[vancouverEvents] = saved;
  await world.service.refresh();
  assert.deepEqual(world.fake.connectionStatus, { connected: true });
});

test('a new address in the same city keeps the device, a new city makes another', async (t) => {
  const world = await createWorld();
  t.after(() => world.app.stop());
  const device = await create(world);
  await world.fake.configUpdated({ area: 'Vancouver', address: '' });
  assert.equal(world.fake.discoveredDevices[0], undefined);
  await world.fake.configUpdated({ place_id: OTTAWA.placeId, service_id: OTTAWA.serviceId });
  const [ottawa] = world.fake.discoveredDevices;
  assert.notEqual(ottawa.external_id, device.external_id);
  assert.equal(world.fake.connectionStatus.connected, true);
});

test('a language change reads again (German: English waste names) and renames the texts', async (t) => {
  const world = await createWorld();
  t.after(() => world.app.stop());
  const device = await create(world);
  await world.fake.configUpdated({ ...CONFIG, language: 'es' });
  assert.equal(world.network.calls.at(-1).searchParams.get('locale'), 'es');
  // ReCollect has no German names: asked in German, it gives none.
  await world.fake.configUpdated({ ...CONFIG, language: 'de' });
  assert.equal(world.network.calls.at(-1).searchParams.get('locale'), 'en');
  assert.equal(world.fake.lastState(featureId(device, 'next_date')), 'Donnerstag, 17. Dezember');
});

test('the "Test the configuration" action: the place and the next collections', async (t) => {
  const world = await createWorld();
  t.after(() => world.app.stop());
  const ack = await world.fake.action('status');
  assert.equal(ack.success, true);
  const text = ack.data.message.fr;
  assert.match(text, /Lieu : 453 W 12th Ave, Vancouver\./);
  assert.match(
    text,
    /Identifiant de lieu 891B8BEC-FDF2-11E1-AEB4-C8F8C365FF45, identifiant de service 193\./,
  );
  assert.match(text, /5 prochaines collectes :\n■ jeu\. 17 déc\. : Green Bin/);
});

test('the "Test the configuration" action fails in red on a problem', async (t) => {
  const world = await createWorld();
  t.after(() => world.app.stop());
  world.network.routes[vancouverEvents] = 503;
  const ack = await world.fake.action('status');
  assert.equal(ack.success, false);
  assert.match(ack.error.fr, /ReCollect est injoignable \(HTTP 503\)/);
});

test('the "Find my place" action lists the matching addresses with their ids', async (t) => {
  const world = await createWorld();
  t.after(() => world.app.stop());
  const ack = await world.fake.action('find_place', { address: '453 W 12th' });
  assert.equal(ack.success, true);
  assert.match(
    ack.data.message.en,
    /2 addresses found:\n■ 453 W 12th Ave, Vancouver: place 891B8BEC-FDF2-11E1-AEB4-C8F8C365FF45, service 193\n/,
  );
  const unknown = await world.fake.action('find_place', { area: 'Atlantis', address: '1 Main' });
  assert.equal(unknown.success, false);
  assert.match(unknown.error.fr, /aucune zone « Atlantis »/);
  world.network.routes['/api/areas/Vancouver/services/waste/address-suggest'] = [];
  const none = await world.fake.action('find_place', { address: 'zzz' });
  assert.equal(none.success, false);
  assert.match(none.error.de, /Keine Adresse passt zu „zzz“/);
});

test('the next_collection scene action: a sentence and numbers for a condition', async (t) => {
  const world = await createWorld({ clock: createClock(local('2026-12-16 20:00')) });
  t.after(() => world.app.stop());
  const ack = await world.fake.sceneAction('next_collection', {});
  assert.equal(ack.success, true);
  assert.deepEqual(ack.data.outputs, {
    sentence: 'Prochaine collecte des déchets demain (jeudi 17 décembre) : Green Bin.',
    date: '2026-12-17',
    types: 'Green Bin',
    days_left: 1,
  });
});

test('the next_collection scene action: none in the days read, then a failure', async (t) => {
  const world = await createWorld({ clock: createClock(local('2027-02-09 08:00')) });
  t.after(() => world.app.stop());
  const ack = await world.fake.sceneAction('next_collection', {});
  assert.equal(ack.success, true);
  assert.equal(ack.data.outputs.days_left, -1);
  assert.match(ack.data.outputs.sentence, /Aucune collecte des déchets prévue dans les 60/);

  const broken = await createWorld({ network: createFetch({ [vancouverEvents]: 500 }) });
  t.after(() => broken.app.stop());
  const failed = await broken.fake.sceneAction('next_collection', {});
  assert.equal(failed.success, false);
  assert.match(failed.error.fr, /HTTP 500/);
});

test('the widget: the next collections, today and tomorrow in orange', async (t) => {
  const world = await createWorld({ clock: createClock(local('2026-12-16 12:00')) });
  t.after(() => world.app.stop());
  await create(world);
  const ack = await world.fake.widgetGet('collections', { settings: {}, language: 'en' });
  assert.equal(ack.success, true);
  validateWidgetContent(ack.data.content);
  const [heading, status] = ack.data.content.components;
  assert.deepEqual(heading, {
    type: 'text',
    variant: 'heading',
    text: 'Collecte des déchets – 453 W 12th Ave,…',
  });
  assert.equal(status.items.length, 5);
  assert.deepEqual(status.items[0], {
    label: 'Thu, Dec 17 · tomorrow',
    value: 'Green Bin',
    color: 'warning',
  });
  assert.deepEqual(status.items[1], {
    label: 'Thu, Dec 24 · in 8 days',
    value: 'Garbage, Green Bin',
    color: 'neutral',
  });
});

test('the widget settings: rows, without the name nor the countdown', async (t) => {
  const world = await createWorld();
  t.after(() => world.app.stop());
  const ack = await world.fake.widgetGet('collections', {
    settings: { rows: '3', show_title: false, show_countdown: false },
    language: 'fr',
  });
  validateWidgetContent(ack.data.content);
  assert.equal(ack.data.content.components.length, 1);
  const [status] = ack.data.content.components;
  assert.deepEqual(
    status.items.map((item) => item.label),
    ['jeu. 17 déc.', 'jeu. 24 déc.', 'lun. 11 janv.'],
  );
  assert.equal(status.items[2].value, 'Start of Christmas Tree Collection, Gar…');
});

test('the widget says what is wrong before any collection is read', async (t) => {
  const world = await createWorld({ config: {} });
  t.after(() => world.app.stop());
  const ack = await world.fake.widgetGet('collections', { settings: {}, language: 'es' });
  validateWidgetContent(ack.data.content);
  assert.match(
    ack.data.content.components[0].text,
    /Indique en la configuración el área ReCollect/,
  );
});

test('ReCollect is read again after the refresh interval only', async (t) => {
  const world = await createWorld({ config: { ...CONFIG, refresh_hours: 3 } });
  t.after(() => world.app.stop());
  assert.equal(world.service.config.refreshHours, 3);
  const before = world.network.calls.length;
  world.clock.advance(2 * HOUR);
  await minutes(world, 60);
  assert.equal(world.network.calls.length, before);
});

test('a configuration saved while the place is being found: the new place wins', async (t) => {
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  const network = createFetch();
  const service = network.routes['/api/areas/Vancouver/services/waste'];
  network.routes['/api/areas/Vancouver/services/waste'] = async () => {
    await gate;
    return service;
  };
  const world = await createWorld({ network, connect: false });
  t.after(() => world.app.stop());
  await world.gladys.connect();
  await world.app.ready;
  const saving = world.fake.configUpdated({
    place_id: OTTAWA.placeId,
    service_id: OTTAWA.serviceId,
  });
  release();
  await saving;
  await world.service.loading;
  assert.equal(world.service.place.serviceId, OTTAWA.serviceId);
  assert.equal(world.fake.discoveredDevices[0].params[1].value, OTTAWA.serviceId);
});

test('a place no longer served: the widget says so instead of failing', async (t) => {
  const world = await createWorld();
  t.after(() => world.app.stop());
  world.network.routes[vancouverEvents] = 404;
  await world.service.refresh();
  const ack = await world.fake.widgetGet('collections', { settings: {}, language: 'en' });
  assert.equal(ack.success, true);
  validateWidgetContent(ack.data.content);
  assert.match(ack.data.content.components[0].text, /no collection calendar for this place/);
});
