# ReCollect Waste

Many cities of Canada and the United States (and a few in Australia and the
United Kingdom) publish their garbage, recycling and green bin calendar through
**ReCollect**: the "collection calendar" or "waste wizard" of their website,
the app of the city. This integration reads that calendar for your address and
brings it into Gladys: the next collection day, the days left, what is
collected, a reminder the evening before, and a dashboard widget.

Tested against the real ReCollect API (Vancouver, Ottawa); developed outside
the areas served: feedback welcome.

## What you get

- A **collection device** with three features: the next collection day, the
  days left until it (0 = today) and the waste collected that day ("Garbage,
  Green Bin").
- A **scene trigger** "Waste collection tomorrow", fired once the day before
  each collection at the hour you choose: time to put the bins out.
- A **scene action** "Next waste collection": the next collection as a sentence
  ready to send or say, with its date, waste and days left.
- A **dashboard widget** with the next collection days, today and tomorrow
  highlighted.

## Requirements

- Gladys Assistant 5.3.0 or later.
- A city that publishes its calendar through ReCollect. If the collection
  calendar of your city's website shows "ReCollect" at the bottom, or its
  address contains `recollect`, it does.
- No account and no API key: the calendar is public.

## Installation

In Gladys, open **Integrations → Install from GitHub** and enter
`https://github.com/guim31/gladys-recollect`. When asked, allow access to the
location of your house: it is only used when you do not enter an address.

## Configuration

### Settings

- **ReCollect area**: usually the name of your city as ReCollect knows it, for
  example `Vancouver` or `Ottawa`. Required, unless both IDs below are
  given: the address is searched within it.
- **Address**: the street number and name. Leave it empty to use the location
  of your house in Gladys (Settings → Houses).
- **Place ID** and **Service ID** (optional): only when the area or the address
  is not found. Both appear in the address of the calendar of your city
  (`…/places/<place>/services/<service>/…`); the **Find my place** action gives
  them too. When both are filled in, they take precedence over the area and
  the address.
- **Language of the texts**: names of the features, dates and sentences of
  the scenes. ReCollect translates the waste names into French and Spanish
  when the city allows it; in German, the waste names stay in English.
- **Refresh interval (hours)**: how often the calendar is read, 6 hours by
  default.
- **Reminder hour (day before)**: the hour, the day before a collection, at
  which the "Waste collection tomorrow" trigger fires (19, that is 7 pm, by
  default).

### Finding your area and place

The **Find my place** action lists the addresses of an area that match what
you type, with their place and service IDs. Leave its fields empty to search
the area and the address of the configuration. Copy your address as listed
into the Address field, or its two IDs into the optional fields, then save.

### Checking

The **Test the configuration** action reads the calendar at once and says the
place found, its IDs and the next five collections. Any problem (unknown area,
address not found, place outside the area served, ReCollect unreachable) is
shown in red, and also as the status of the integration.

After saving, open the **Discover** tab of the integration and add the
collection device.

## Device

| Feature                   | Type              | Value                                     |
| ------------------------- | ----------------- | ----------------------------------------- |
| Next collection           | text              | "Thursday, December 17"                   |
| Days until the collection | duration, in days | 0 on the collection day, 1 the day before |
| Waste collected next      | text              | "Garbage, Green Bin"                      |

The device belongs to the city (the ReCollect service), not to the address:
changing the address within the same city keeps the device, its history and
your scenes. Without any collection in the next 60 days, both texts say "No
collection scheduled" and the day count is not updated.

## Dashboard widget

**Waste collections** lists the next collection days, one row each: the date,
"tomorrow" or "in 8 days", and the waste collected. Today and tomorrow are
orange. Its settings: the number of collections shown (3, 5 or 10), and
whether to show the name of the device and the countdown.

## Scene trigger

**Waste collection tomorrow** fires once per collection, the day before, at
the reminder hour. If Gladys or the integration starts later that evening, it
fires at start; it never fires twice for the same collection, even after a
restart. It passes on to the scene actions:

- **Waste collected**: "Garbage, Green Bin";
- **Date (YYYY-MM-DD)**: the day of the collection;
- **Reminder sentence**: "Waste collection tomorrow: Garbage, Green Bin.", in
  the language of the configuration.

## Scene action

**Next waste collection** gives:

- **Sentence**: "Next waste collection tomorrow (Thursday, December 17): Green
  Bin.";
- **Date (YYYY-MM-DD)**, **Waste collected**;
- **Days left**: a number, -1 without any collection in the next 60 days.

Follow it with "Continue only if" on the days left to act only on some days.

## Scene examples

- Every evening the day before: trigger "Waste collection tomorrow", then send
  a message with the reminder sentence to the household.
- Every morning at 7: action "Next waste collection", "Continue only if" the
  days left equal 0, then say the sentence on a speaker.
- Green bin week only: trigger "Waste collection tomorrow", then a message
  that includes the waste collected, so you see at a glance which bins go out.

## Data and refresh

- The calendar is read from the public ReCollect API every few hours (one
  request), 60 days ahead, then an hour later after a failure. The place is
  found once (two more requests at most) and again when the configuration
  changes. Please keep the refresh interval reasonable: the API is free and
  shared by every city that uses it.
- The days left and the reminder are computed every minute from the calendar
  kept, without any request, in the time zone of Gladys.
- Only pickups are kept: drop-off days, depot events and holidays are not
  collections. A collection moved by a holiday appears on its new day, as
  your city publishes it.
- The integration stores only the date of the last reminder fired, in its
  `/data` volume. Your address, or without it the coordinates of your house (rounded to about
  10 m), is sent to ReCollect only to find your place.

## Troubleshooting

- **"ReCollect knows no area named …"**: check the spelling on the calendar
  page of your city, or use the place and service IDs.
- **"No address matching …"**: enter the street number and name only, without
  the city, the province or the postal code.
- **"ReCollect has no collection calendar for this place and service"**: the
  address or the house is outside the area served; check the location of your
  house in Gladys.
- **The device is not in the Discover tab**: run **Test the configuration** and
  read the message.
- Logs: in Gladys, Integrations → ReCollect Waste → Logs. Set `LOG_LEVEL=debug`
  for one line per read.

## Limitations

- One place per integration.
- The calendar is the one the city publishes in ReCollect: an unannounced
  change reaches Gladys at the next read.
- The waste names are the ones of the city; ReCollect has no German names.
- Not affiliated with ReCollect Systems or with the cities that use it.

## Credits

- [ReCollect](https://recollect.net), whose public API this integration reads.
- The Home Assistant `recollect_waste` integration and the
  [aiorecollect](https://github.com/bachya/aiorecollect) library by Aaron
  Bach (MIT), which showed how to read the events.
- Built with the
  [Gladys integration SDK](https://github.com/GladysAssistant/integration-sdk-js).
