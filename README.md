# PixelFlux

<div align="center">
  <p><strong>A self-hosted pixel dashboard that turns time, weather, and live signals into motion.</strong></p>
  <p>Browser-based. Local-first. Built for kiosk displays, desk dashboards, and always-on status boards.</p>
  <p>
    <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white">
    <img alt="React" src="https://img.shields.io/badge/React-19-111111?style=for-the-badge&logo=react&logoColor=61DAFB">
    <img alt="Fastify" src="https://img.shields.io/badge/Fastify-5-111111?style=for-the-badge&logo=fastify&logoColor=white">
    <img alt="SQLite" src="https://img.shields.io/badge/SQLite-node%3Asqlite-003B57?style=for-the-badge&logo=sqlite&logoColor=white">
    <img alt="Vitest" src="https://img.shields.io/badge/Tested_with-Vitest-6E9F18?style=for-the-badge&logo=vitest&logoColor=white">
  </p>
</div>

## What PixelFlux Is

PixelFlux is a self-hosted smart display inspired by pixel clocks, but designed as its own browser-native system.

It gives you:

- a dedicated fullscreen display route
- a settings workspace for arranging tiles and tuning the display
- a `38 x 9` pixel matrix renderer with bright text, colored icons, marquee text, and rotation playback
- built-in tiles for time, weather, calendars, JSON endpoints, and n8n/webhook-driven metrics
- local persistence with SQLite so your setup survives restarts

## Why It Feels Different

- **Display-first UI**: `/display` is treated like a real kiosk surface, not a widget inside a web page.
- **Matrix-native rendering**: text, icons, and marquees are rendered as pixel art, not CSS text pretending to be a display.
- **Self-hosted by default**: no cloud account, no device lock-in, no proprietary control plane.
- **Useful integrations now**: private ICS feeds, uploaded `.ics` files, generic JSON sources, and n8n workflows are already supported.
- **Operationally simple**: React frontend, Fastify backend, SQLite persistence, and a small test suite around core behavior.

## Core Experience

| Route | Purpose |
| --- | --- |
| `/settings` | Main control surface for global display settings, live preview, tile creation, ordering, import/export, and source testing |
| `/display` | Fullscreen-ready pixel display with hover-only controls, tap-to-advance, fullscreen toggle, and auto-rotation toggle |
| `/api/health` | Basic health endpoint |

## Built-In Tile Types

| Tile | Input | Output | Default refresh |
| --- | --- | --- | --- |
| `clock` | Local time with timezone/locale options | Pixel clockface with `classic`, `split + seconds`, or `minimal` faces | Manual |
| `weather` | Open-Meteo current weather using global location | Temperature plus weather icon | Every 10 minutes |
| `calendar` | ICS URL or uploaded `.ics` file | Calendar icon plus scrolling `title date time` text | Every 15 minutes |
| `http_metric` | Any JSON endpoint with dot-path extraction | Title/value metric tile | Every 5 minutes |
| `webhook_metric` | Outbound POST to n8n or another webhook | Returned icon plus returned data | Every 5 minutes |

## Visual Model

PixelFlux currently renders to a logical `38 x 9` matrix.

- Static text and icons are centered on the matrix.
- Calendar text scrolls continuously from right to left with a fixed calendar icon.
- Clicking or tapping the display advances to the next tile immediately.
- Auto tile switching can be paused from the display overlay without stopping per-tile animation.
- Off pixels, brightness, and scroll speed are configurable globally.

## Architecture

```mermaid
flowchart LR
  A[React Settings UI<br>/settings] --> B[Fastify API]
  C[React Display UI<br>/display] --> B
  B --> D[RefreshService]
  B --> E[SQLite<br>pixelflux.db]
  D --> F[Open-Meteo]
  D --> G[ICS URL / Uploaded ICS]
  D --> H[HTTP JSON Endpoint]
  D --> I[n8n Webhook]
  D --> J[Shared Matrix Renderer]
  J --> C
```

## Quick Start

### Prerequisites

- Node.js with built-in `node:sqlite` support
- npm

### Install

```bash
npm install
```

### Run In Development

```bash
npm run dev
```

Then open:

- `http://localhost:5173/settings`
- `http://localhost:5173/display`

Development notes:

- Vite runs on `5173`
- Fastify runs on `3001`
- `/api/*` requests from Vite are proxied to the Fastify server

### Run A Production Build

```bash
npm run build
npm run start
```

Then open:

- `http://127.0.0.1:3001/settings`
- `http://127.0.0.1:3001/display`

## Typical Setup Flow

1. Open `/settings`
2. Tune the global display settings
3. Search and save your weather location
4. Add the tiles you want in rotation
5. Reorder the queue
6. Test HTTP or n8n sources
7. Open `/display` on the screen you want to use

## n8n / Webhook Contract

PixelFlux treats the webhook tile as an outbound request to your automation workflow.

### Request behavior

- Method: `POST`
- Header: `action: <configured action>`
- Optional extra headers via `headersJson`
- Optional auth token via the configured token header
- Optional JSON body via `bodyJson`

### Expected JSON response

```json
{
  "icon": "train",
  "data": "Piccadilly 3m"
}
```

Notes:

- `data` is required
- `icon` is optional, but if present it must match a built-in icon id
- invalid or unknown icon ids fall back to the default webhook icon
- the settings UI includes an icon preview modal so you can inspect available icons visually

## Calendar Options

PixelFlux supports two calendar input modes:

| Mode | Best for |
| --- | --- |
| Private ICS URL | A private secret link from Google Calendar, iCloud, Fastmail, or another calendar service |
| Uploaded `.ics` file | A local export or synced ICS file that you do not want exposed as a remote URL |

Calendar tiles display:

- the event title
- the date
- the time when the event is not all-day

The icon stays fixed while the text scrolls left.

## Backup And Import

PixelFlux can export and import tile configurations from the settings UI.

What gets exported:

- tile type
- tile name
- enabled state
- order
- duration
- tile config

What does **not** get exported:

- cached runtime state
- source status history
- uploaded ICS file contents

Important note:

> Uploaded ICS files are intentionally excluded from backups. Re-upload them after import.

## Persistence And Generated Files

| Path | Purpose |
| --- | --- |
| `pixelflux.db` | Main SQLite database for settings, tiles, cached state, and runtime metadata |
| `storage/calendar-uploads/` | Uploaded ICS files used by calendar tiles |
| `dist/client/` | Production frontend build |
| `dist/server/` | Production backend build |

## API Surface

The app currently exposes the following main endpoints:

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/settings` | Load global settings |
| `PUT` | `/api/settings` | Save global settings |
| `GET` | `/api/apps` | List tiles and tile definitions |
| `POST` | `/api/apps` | Create a tile |
| `PUT` | `/api/apps` | Save a tile |
| `DELETE` | `/api/apps/:id` | Delete a tile |
| `GET` | `/api/apps/backup` | Export tile backup JSON |
| `POST` | `/api/apps/import` | Import tile backup JSON |
| `GET` | `/api/icons` | List available icon ids and labels |
| `POST` | `/api/integrations/http/:id/test` | Test an HTTP metric tile |
| `POST` | `/api/integrations/webhook/:id/test` | Test a webhook/n8n tile |
| `POST` | `/api/calendar/uploads` | Upload an ICS file |
| `GET` | `/api/display/preview` | Get the current rendered playlist |
| `GET` | `/api/weather/locations?q=...` | Search weather locations |
| `GET` | `/api/health` | Health check |

## Project Structure

```text
src/
  client/
    components/
    routes/
  server/
    providers/
    services/
  shared/
    display/
tests/
```

Key areas:

- `src/client/routes/settings-page.tsx`: settings workspace
- `src/client/routes/display-page.tsx`: fullscreen display route
- `src/shared/display/`: matrix renderer, icons, text rendering, marquee, scheduler
- `src/server/providers/`: weather, calendar, HTTP, and webhook integrations
- `src/server/services/refresh-service.ts`: refresh scheduling and preview assembly
- `src/server/db.ts`: SQLite persistence and backup/import behavior

## Scripts

```bash
npm run dev         # Vite + Fastify in development
npm run build       # Build client and server
npm run start       # Run the built server
npm run test        # Run the Vitest suite
npm run test:watch  # Watch mode
```

## Testing

The test suite currently covers:

- renderer behavior
- calendar parsing and upcoming-event selection
- webhook and HTTP integrations
- display player timing and tile advancement
- backup/import behavior
- delete behavior
- settings page interactions

Run everything with:

```bash
npm test
```

## Current Scope

PixelFlux is intentionally focused on display and data rotation.

Currently included:

- fullscreen display playback
- tile rotation and manual tile skip
- clock, weather, calendar, HTTP, and n8n tiles
- backup/import for tile configuration
- uploaded ICS support

Not currently included:

- alarms
- timers
- audio
- interruptive push notifications
- cloud account sync

---

Developed using Codex.
