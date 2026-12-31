# downloader

A self-hosted download manager with a web UI, JSON API and MCP endpoint for agents.
Written in [Blood](https://blood-lang.org/).

Downloads files and folders from Mega, Pixeldrain, Gofile, Archive.org, Dropbox, FuckingFast, MediaFire, 1fichier, Google Drive, Filecrypt containers, and direct HTTP/HTTPS links. Adding a link lists its files and waits for you to choose; adding a folder again (or "Check for new") pre-selects only files that haven't been downloaded before, even if earlier files were moved away. See [PLAN.md](PLAN.md) for what comes next.

## Usage

Use the pre-built image with `/data` for the database and `/downloads` for the downloaded files:

```sh
docker run -it -p 8080:8080 \
    -v downloader-data:/data \
    -v /path/to/downloads:/downloads \
    ghcr.io/danielfrg/downloader:latest
```

- `/data` holds the SQLite database and `/downloads` holds finished files (unfinished parts live in `/downloads/.incomplete`).
- Runs as user `1000`, which must be able to write to both volumes.
- Run only one instance per `/data` volume.
- In Kubernetes, a Service named `downloader` injects a `DOWNLOADER_PORT` env var that isn't a port number — set `enableServiceLinks: false` on the pod spec.
- There is no login: only expose it to computers you trust.

## Folders and API

Links can be given a folder name like `my-show` (lowercase letters, numbers and single dashes) so files go into that folder instead of the site's own folder; multiple links can share a name.

All JSON endpoints live in `server/routes/api.blood` under `/api`:

```sh
curl http://localhost:8080/api/downloads --json '{"links": ["https://mega.nz/folder/ID#KEY"], "folder": "my-show"}'
```

That lists the files without starting them. `POST /api/downloads/ID/choose` with `{"files": [1, 2]}` downloads the chosen files, or pass `"start": true` next to `links` to download everything new automatically (containers always wait for you to choose).

## Click'n'Load

To send Click'n'Load buttons from browser pages to downloader (even when it runs on another host):

1. Install a userscript extension such as Tampermonkey or Violentmonkey.
2. Open `/clicknload.user.js` at your downloader address and install it.

Clicking a Click'n'Load button opens downloader with the links and folder name filled in without starting any download. Encrypted buttons require downloader to be opened over HTTPS or `localhost`. Captchas and container pages (such as Filecrypt) are always opened by you in the browser.

## MCP

Agents connect to `/mcp` over Streamable HTTP. In Claude Code:

```sh
claude mcp add --transport http downloader https://downloader.example.com/mcp
```

They can check status, list packages and progress, add links, hand links to an open container, choose files, check for new files, remove packages, and retry failed downloads.

## Settings

Environment variables (`just` also loads `.env`):

| Variable | Desc |
|---|---|
| `DOWNLOADER_HOST`, `DOWNLOADER_PORT` | Where to listen. Only `127.0.0.1:8090` unless set (`0.0.0.0:8080` in the container) |
| `DOWNLOADER_DIR` | Where downloaded files go (`../data/downloads`, `/downloads` in the container) |
| `DOWNLOADER_DATABASE` | The SQLite file remembering packages and finished files (`../data/downloader.db`, `/data/downloader.db` in the container) |
| `DOWNLOADER_WEB`, `DOWNLOADER_VITE` | The built web client (`../web/dist`, `/app/web` in the container), or Vite's dev server address |
| `DOWNLOADER_GDRIVE_API_KEY` | Optional Google Drive API v3 key; public endpoints are used when unset |

Moving downloaded files or changing `DOWNLOADER_DIR` later is fine: finished files are tracked by site and remote ID.

## Development

Dependencies are [Blood](https://blood-lang.org/), Node, pnpm, just and watchexec:

```sh
just install  # once
just dev
```

- Web UI: http://localhost:8090
- JSON API: http://localhost:8090/api/downloads
- MCP: http://localhost:8090/mcp

Run `just check` for tests, type checks and lint, and `just build` to build the web client and server binary. `.github/workflows/image.yml` tests, builds and publishes the container image from `main`; `scripts/container-smoke.sh IMAGE` checks a built image.
