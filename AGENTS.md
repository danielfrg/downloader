# Agent instructions

downloader is a self-hosted download manager written in Blood, in the spirit of JDownloader and pyLoad.
It downloads from Mega, Pixeldrain, Gofile, Archive.org, Dropbox, FuckingFast, MediaFire, 1fichier,
Google Drive, Filecrypt containers, and direct HTTP/HTTPS links: see [PLAN.md](PLAN.md) for what comes next.

The sources of both are good references for how a site works: `~/code/pyload` and `~/code/jdownloader`.
Learn from them, but don't copy their code: they have their own licenses.

## Server structure

Laravel-like. In `server/`:

- `main.blood`: starts the app, nothing else
- `bootstrap/`: puts settings, services and routes together
- `routes/`: every URL, in one place
- `handlers/`: one per resource: reads the request, returns the response
- `services/`: what handlers and workers use, swappable in tests
- `workers/`: what runs in the background: listing links and downloading files
- `internal/`: code that knows nothing about HTTP
- `tests/`: tests that go through the routes

There are three ways in, over the same services. What one can do, the others should too:

- `routes/web.blood`: pages for the browser, rendered with Inertia (`internal/inertia/`). A handler
  names a Svelte component in `web/src/pages/` and gives it props.
- `routes/api.blood`: the JSON API, under `/api`.
- `/mcp`: for agents. `internal/mcp/` has the protocol, and `handlers/mcp.blood` the tools.

There is no login. `routes/own_pages.blood` refuses changes from pages of other sites.

The server answers requests in one thread, so a handler must never wait for the network: it writes to the
database, and a worker does the rest.

A new site is a folder in `internal/`, like `internal/mega/` or `internal/pixeldrain/`, that lists a link and
downloads a file, and an entry in `services/sites.blood`. Shared site types (`Listing`, `RemoteFile`, `Error`,
`LinkMatch`) and the shared HTTP layer (mockable `Http` service, SSRF guard, redirect follower, probing,
resumable downloader, and HTML/URL parsing helpers) live in `internal/sites/`. Plain `http(s)://` fallback
links live in `internal/http/`. The id a site gives a file must stay the same, because that is how a file
that was downloaded already is recognized.

## Web client structure

Svelte 5, Inertia and TypeScript. In `web/src/`:

- `pages/`: one component per page, named by the handlers (`Downloads/Index`)
- `components/`: what pages share
- `../public/clicknload.user.js`: a script for people's browsers. The server puts its own address in it
- `lib/`: helpers, and `types.ts`, which mirrors the Blood structs the pages are given
- `design-system/`: the Cadence theme and shared components, synced from the design system. Never edit
  it here: change it there and run `pnpm sync`.

Components come from `@ui-sdk/svelte`, pinned to the version the design system uses. Read
`web/node_modules/@ui-sdk/svelte/docs/llms.txt` before using it. Use the tokens in
`design-system/theme/tokens.css` for colors and sizes, and look at both light and dark.

## Blood

- It is pre-alpha: don't guess syntax or library APIs. Run `blood guide`, `blood guide std`,
  `blood guide list` or `blood show NAME`.
- After edits run `just test`, and `just check` before finishing. Run Blood commands one at a time.
- Keep the package in `server/`: Blood refuses symlinks, so it can't share a folder with
  `node_modules`.

Never include real hostnames, domains or IPs in the repo; use example.com and
RFC 5737 addresses in docs and tests.
