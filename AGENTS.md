# Agent instructions

downloader is a self-hosted download manager written in Blood, with a web client in Svelte, in the spirit of JDownloader and pyLoad.
It downloads from Mega, Pixeldrain, Gofile, Archive.org, Dropbox, FuckingFast, MediaFire, 1fichier, Google Drive, Filecrypt containers, and direct HTTP/HTTPS links: see [PLAN.md](PLAN.md) for what comes next.

It uses the Blood programming language. If you don't have it, you can set it up
by following these instructions: https://github.com/anomalyco/blood and read its skill.

## Development

Dependencies are: [Blood](https://blood-lang.org/), Node, pnpm, just and watchexec.

```sh
just install  # Install language deps
just dev
```

http://localhost:8090 runs the web UI, JSON API (`/api/downloads`) and MCP endpoint (`/mcp`).

## Vial framework

Vial provides reusable HTTP, auth, MCP and SQLite infrastructure shared across Blood apps:
https://github.com/danielfrg/vial

- By default `server/package.blood` points to Vial's GitHub `main` branch (`Dockerfile` and CI always fetch from GitHub via `blood pkg fetch`).
- For local framework development, edit the sibling checkout at `../vial`, commit there, and run `just vial-local` to lock against `../vial`.
- Before committing or pushing `downloader`, push `../vial` and run `just vial-remote` so `server/package.blood` and `server/package.lock` point back to GitHub `main` — never commit a `file://` URL.
- Run `just vial-update` to pull newer commits from Vial's `main` branch.

## Server structure

A Laravel-like structure in `server/`:

- `main.blood`: starts the app, nothing else
- `bootstrap/`: puts settings, services and routes together
- `routes/`: every URL, in one place, and `own_pages.blood`, which refuses cross-site mutations (`vial.web.check_origin_if_present`) and sets default security headers
- `handlers/`: one per resource: reads the request, returns the response
- `services/`: what handlers and workers use, swappable in tests
- `workers/`: what runs in the background: listing links and downloading files
- `internal/`: app-specific domain code that knows nothing about HTTP
- `tests/`: tests that go through the routes

There are three ways in, over the same services. What one can do, the others should too:

- `routes/web.blood`: pages for the browser rendered with Inertia (`vial.web.inertia_render`), static assets (`vial.web.serve_asset`), `/clicknload.user.js`, `/healthz` and `/mcp`.
- `routes/api.blood`: the JSON API, under `/api`.
- `/mcp`: for agents (`vial.mcp` + `handlers/mcp.blood`).

Rules:

- There is no login. `routes/own_pages.blood` refuses changes from pages of other sites.
- The server answers requests in one thread, so a handler must never wait for the network: it writes to the database, and a worker does the rest.
- A new site is a folder in `internal/`, like `internal/mega/` or `internal/pixeldrain/`, that lists a link and downloads a file, and an entry in `services/sites.blood`. Shared site types (`Listing`, `RemoteFile`, `Error`, `LinkMatch`) and the shared HTTP layer (mockable `Http` service, SSRF guard, redirect follower, probing, resumable downloader, and HTML/URL parsing helpers) live in `internal/sites/`. Plain `http(s)://` fallback links live in `internal/http/`. The id a site gives a file must stay the same, because that is how a file that was downloaded already is recognized.
- A trap stops the whole server: never index, slice, or do unchecked arithmetic on external input without bounds checks.

## Container

The `Dockerfile` builds everything on Linux, and its `test` stage runs the tests there.
`.github/workflows/image.yml` does both, checks the image with `scripts/container-smoke.sh` and publishes
it from `main`.

## Web client structure

Svelte 5, Inertia and TypeScript. In `web/src/`:

- `pages/`: one component per page, named by the handlers (`Downloads/Index`)
- `components/`: what pages share
- `../public/clicknload.user.js`: a script for people's browsers. The server puts its own address in it
- `lib/`: helpers, and `types.ts`, which mirrors the Blood structs the pages are given
- `design-system/`: synced from `../design-system` (Cadence theme + shared components). Never edit it here — if a theme or shared component change makes sense for other apps too, edit it in `../design-system` and run `pnpm sync downloader` there.

Components come from `@ui-sdk/svelte`, pinned to the version the theme uses. Read
`web/node_modules/@ui-sdk/svelte/docs/llms.txt` before using it. Use the tokens in
`design-system/theme/tokens.css` for colors and sizes, and look at both light and dark.

## Blood

- It is pre-alpha: don't guess syntax or library APIs. Run `blood guide`, `blood guide std`,
  `blood guide list` or `blood show NAME`. Lookups only work while the package compiles.
- After edits run `just test`, and `just check` before finishing. Run Blood commands one at a time.
- Keep the package in `server/`: Blood refuses symlinks, so it can't share a folder with
  `node_modules`.

Never include real hostnames, domains or IPs in the repo; use example.com and
RFC 5737 addresses in docs and tests.
