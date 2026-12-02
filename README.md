# Search Make Scenarios

Search, browse, and open [Make.com](https://www.make.com) scenarios across all your organizations, teams, and zones — directly from Raycast.

## Features

- **Unified search** — Search scenarios and organizations in one place with a type filter
- **Scenario search** — Browse all scenarios with filtering by organization or team
- **Organization search** — Quickly jump to any organization's scenarios page
- **Multi-zone support** — Works across EU1, EU2, US1, US2, and Celonis zones
- **Smart sorting** — Your own recently edited scenarios appear first
- **Quick actions** — Open in Make.com, copy scenario URLs, and copy webhook URLs
- **Concurrent loading** — Fetches data from all organizations in parallel for fast results
- **Graceful degradation** — Organizations without API access (free plans) are shown separately

## Commands

| Command | Description |
| --- | --- |
| **Search Make** | Unified search across scenarios and organizations with a type dropdown filter |
| **Search Make Scenarios** | Browse all scenarios with filtering by organization or team |
| **Search Make Organizations** | Search organizations and jump to their scenarios page |
| **Manage Make Tokens** | Add or remove the API tokens search uses, one per organization |

## Setup

Make issues API tokens bound to a single organization, so search covers the
organizations you have added a token for.

1. Install the extension
2. Create an API token in Make for each organization you work in
3. Run **Manage Make Tokens** → **Add Organization-Scoped Token** and paste each one. The organization
   and zone are detected automatically; tokens are kept in Raycast's encrypted storage.
4. Search resyncs on its next open. When a search finds nothing, a "No results found" row
   links straight to **Manage Make Tokens** in case the scenario lives in another organization.

A legacy global token (one token for every organization) keeps working until Make
retires global tokens: set **Global API Token (legacy)** and its **Zone** in the
extension preferences. It is used for any organization without its own token. Both
the bare token value and the `Token xxx` format are accepted.

## Supported Zones

- EU1 (`eu1.make.com`)
- EU2 (`eu2.make.com`)
- US1 (`us1.make.com`)
- US2 (`us2.make.com`)
- Celonis EU (`eu1.make.celonis.com`)
- Celonis US (`us1.make.celonis.com`)

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Enter` | Open scenario / organization in Make.com |
| `Cmd + C` | Copy URL to clipboard |
| `Cmd + Shift + C` | Copy webhook URL (scenarios with webhooks) |
| `Cmd + R` | Refresh data |

## Release

- Install dependencies: `npm ci`
- Run release checks: `npm run check`
- Bump version and tag:
  - Patch (`x.x.n`): `npm run release:patch`
  - Minor (`x.n.0`): `npm run release:minor`
  - Major (`n.0.0`): `npm run release:major`
- Follow the checklist in `docs/release-checklist.md`
