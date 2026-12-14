// -----------------------------------------------------------------------------
// Scene actions (manifest `scene_actions`, Gladys 5.1+).
//
// - next_collection: the next collection as a sentence ready for a message or
//   a speaker ("Next waste collection tomorrow (Thursday, December 17):
//   Garbage, Green Bin."), plus its date, waste types and days left for a
//   "Continue only if" step (-1 without any collection in the days read).
//
// A scene action does not receive the user's language: the sentence follows
// the `language` of the configuration. A failure (ReCollect not read, a
// configuration problem) is thrown, so Gladys shows it in red.
// -----------------------------------------------------------------------------

import { nextPickup, typesText } from './devices.js';
import { ActionFailure } from './failures.js';
import { TEXT, render } from './messages.js';

export const SCENE_ACTIONS = {
  async next_collection(service) {
    await service.firstReading();
    if (!service.pickups) {
      throw new ActionFailure(service.problem?.text ?? render(TEXT, 'notRead'));
    }
    const next = nextPickup(service.pickups, service.today());
    return {
      sentence: service.sentence(service.config.language),
      date: next?.date ?? '',
      types: next ? typesText(next.types) : '',
      days_left: next ? next.daysLeft : -1,
    };
  },
};
