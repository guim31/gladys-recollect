# ReCollect Waste for Gladys Assistant

An external integration for [Gladys Assistant](https://gladysassistant.com)
that brings the **waste collection calendar** of the cities served by
[ReCollect](https://recollect.net) into Gladys: many cities of Canada and the
United States, and a few in Australia and the United Kingdom.

Tested against the real ReCollect API (Vancouver, Ottawa); developed outside
the areas served: feedback welcome.

## What you get in Gladys

- A **collection device**: the next collection day, the days left until it and
  the waste collected that day.
- A **"Waste collection tomorrow" scene trigger**, the day before each
  collection at the hour you choose, fired once even across restarts.
- A **"Next waste collection" scene action**: a sentence ready to send or say,
  with the date, the waste and the days left.
- A **"Waste collections" dashboard widget** with the next collection days.
- **"Test the configuration"** and **"Find my place"** actions.
- Texts in English, French, German and Spanish.

## Requirements

- Gladys Assistant 5.3.0 or later.
- A city that publishes its calendar through ReCollect. No account, no API key.

## Installation

In Gladys: **Integrations → Install from GitHub**, then enter
`https://github.com/guim31/gladys-recollect`. Enter the ReCollect area of your
city (usually its name) and your address, or leave the address empty to use the
location of your house in Gladys. Save, then add the collection device from the
**Discover** tab.

The full user documentation is in [`docs/en.md`](docs/en.md) (also in
[French](docs/fr.md), [German](docs/de.md) and [Spanish](docs/es.md)).

## How it works

The integration reads the public ReCollect API, the one the city websites use:

- `GET /api/areas/<area>/services/waste`: the waste service of the area;
- `GET /api/areas/<area>/services/waste/address-suggest?q=…`: the place of an
  address;
- `GET /api/lookup/<lat>,<lon>.json`: the place of the coordinates of the house;
- `GET /api/places/<place>/services/<service>/events?after=…&before=…`: the
  collection days, 60 days ahead, every few hours (6 by default).

Only the pickups are kept, by day, under the names the city gives them (in
French or Spanish when the city translates them). Every minute, without any
request, the days left are recomputed in the time zone of Gladys and the
reminder fires at the chosen hour the day before.

## Limitations

- One place per integration.
- ReCollect has no German waste names: they stay in English.
- The calendar is the one the city publishes; an unannounced change reaches
  Gladys at the next read.
- Not affiliated with ReCollect Systems or with the cities that use it.

## Development

```bash
npm install
npm test               # node --test, against the SDK's fake Gladys; no network
npm run lint
npm run format:check
npx -y github:GladysAssistant/integration-store --skip-image-check .
```

The tests run on real answers of the ReCollect API captured on 2026-12-14
(`test/fixtures/api`, the city halls of Vancouver and Ottawa, public places).

## Credits

- [ReCollect](https://recollect.net), whose public API this integration reads.
  The cover shows the official Routeware ReCollect logo, taken from
  [routeware.com](https://routeware.com/); it is a trademark of its owner.
- The Home Assistant
  [`recollect_waste`](https://www.home-assistant.io/integrations/recollect_waste/)
  integration (Apache 2.0) and the
  [aiorecollect](https://github.com/bachya/aiorecollect) library by Aaron Bach
  (MIT), which showed how to read the events.
- Built from the official
  [JavaScript template](https://github.com/GladysAssistant/integration-template-js)
  with the [Gladys integration SDK](https://github.com/GladysAssistant/integration-sdk-js).

## License

[Apache 2.0](LICENSE).
