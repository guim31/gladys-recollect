// -----------------------------------------------------------------------------
// Registers every SDK handler on a GladysIntegration (or the SDK's fake Gladys)
// and returns the service, so index.js stays a few lines and the tests drive
// the very same wiring.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './config.js';
import { INIT_FAILED } from './messages.js';
import { SCENE_ACTIONS } from './scenes.js';
import { WasteCollection } from './service.js';
import { createStore } from './store.js';
import { WIDGETS } from './widgets.js';

const logger = createLogger({ name: 'recollect-app' });

/**
 * @param {object} gladys GladysIntegration instance
 * @param {object} [options] test seams: fetch, now, zone, store, timers
 */
export function registerHandlers(gladys, options = {}) {
  const service = new WasteCollection({
    gladys,
    fetch: options.fetch,
    now: options.now,
    zone: options.zone,
    store: options.store === undefined ? createStore() : options.store,
    timers: options.timers ?? true,
  });

  // Resolved once the service has started; every handler waits for it, so a
  // request arriving during the start is not lost.
  let resolveReady;
  const ready = new Promise((resolve) => {
    resolveReady = resolve;
  });
  let started = false;
  const whenReady =
    (fn) =>
    async (...args) => {
      await ready;
      return fn(...args);
    };

  gladys.on('connected', async () => {
    try {
      const config = normalizeConfig(await gladys.getConfig());
      if (started) {
        // A reconnection (Gladys restarted): publish everything again.
        await service.resync(config);
        return;
      }
      started = true;
      await service.start(config);
    } catch (err) {
      logger.error('Initialization failed', err);
      await gladys.setConnectionStatus(false, INIT_FAILED).catch(() => {});
    } finally {
      resolveReady();
    }
  });

  // Devices are published with should_poll: false (the service's own minute
  // clock); this only serves a Gladys that would poll anyway: no request.
  gladys.onPoll(whenReady(() => service.tick()));

  gladys.onScanRequest(whenReady(() => service.refresh({ discover: true })));

  gladys.onDeviceCreated(whenReady(() => service.onDeviceCreated()));

  // The widget shows the name given in Gladys.
  gladys.onDeviceUpdated(whenReady(async () => service.refreshWidget()));
  gladys.onDeviceDeleted(whenReady(async () => service.refreshWidget()));

  gladys.onConfigUpdated(whenReady((newConfig) => service.reconfigure(normalizeConfig(newConfig))));

  const actions = {
    status: () => service.status(),
    find_place: (fields) => service.findPlace(fields),
  };
  for (const [key, handler] of Object.entries(actions)) {
    gladys.onAction(key, whenReady(handler));
  }

  for (const [key, handler] of Object.entries(SCENE_ACTIONS)) {
    gladys.onSceneAction(
      key,
      whenReady((fields) => handler(service, { fields })),
    );
  }

  for (const [key, widget] of Object.entries(WIDGETS)) {
    gladys.onWidgetGet(
      key,
      whenReady((request) => widget.get(service, request)),
    );
  }

  return {
    service,
    ready,
    actions: Object.keys(actions),
    stop: () => service.stop(),
  };
}
