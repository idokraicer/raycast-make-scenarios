# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Demo mode (development only, behind a flag file) that fills every command with
  made-up data for Store screenshots.
- Published to the Optimate organization's private Raycast store.
- Store screenshots (made with demo mode), including webhook search and the
  Copy Webhook URL action.

### Fixed

- The Zone preference is optional, so a fresh install no longer opens on a setup
  screen; it only matters for the legacy global token.

### Removed

- The Search Make Scenarios and Search Make Organizations commands. Search Make
  covers both with its type, status and organization filters, and this keeps the
  extension within the Raycast Teams Free command limit.

## [0.2.0] - 2026-12-02

### Added

- Manage Make Tokens command: store one Make API token per organization (Make's
  organization-scoped tokens), with organization and zone detected automatically.
- A search with no results shows a "No results found" row that suggests adding an
  organization-scoped API key and opens Manage Make Tokens.
- GitHub Actions CI workflow that runs lint, tests, and build checks.
- Release checklist documentation.
- MIT license file.
- Vitest test runner integration via npm scripts.

### Changed

- Every request uses the token of the scenario's organization; organization
  discovery merges the organizations of all stored tokens.
- The API Token preference is now optional: a legacy global token that keeps
  serving organizations without their own token until Make retires global tokens.
- Adding or removing a token triggers a catalog resync on the next search.
- Global tokens can no longer be added in Manage Make Tokens; it accepts
  organization-scoped tokens only.

### Fixed

- A background catalog refresh no longer keeps the search list spinning; the list
  spins only while the current query loads (or while there is no catalog yet).
- A sync lock left by a command that closed or reloaded mid-sync is recovered after
  2 minutes instead of blocking syncs for 30 minutes (the lock's pid is the shared
  Raycast Backend process, which never exits).

## [0.1.0] - 2026-03-09

### Added

- Initial Raycast extension release for searching Make.com scenarios and organizations.
