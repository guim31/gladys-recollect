# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.0.0] - 2026-12-14

### Added

- The next waste collection days of a city served by ReCollect (Canada, United
  States), found from the ReCollect area and your address, the location of
  your house in Gladys, or the place and service IDs.
- A collection device: next collection day, days left, waste collected.
- A "Waste collection tomorrow" scene trigger, the day before each collection
  at the hour you choose, fired once even across restarts.
- A "Next waste collection" scene action: a sentence ready to send or say, the
  date, the waste and the days left.
- A "Waste collections" dashboard widget with the next collection days.
- "Test the configuration" and "Find my place" actions.
- Texts in English, French, German and Spanish.

[Unreleased]: https://github.com/guim31/gladys-recollect/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/guim31/gladys-recollect/releases/tag/v1.0.0
