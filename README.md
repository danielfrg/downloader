# downloader

A self-hosted download manager written in Blood, with a web UI, a JSON API and an MCP endpoint.

It downloads files and folders from Mega, Pixeldrain, Gofile, Archive.org, Dropbox, FuckingFast, MediaFire,
1fichier, Google Drive, Filecrypt containers, and direct HTTP/HTTPS file links. Adding a link shows its
files, and nothing is downloaded until you choose some. Adding a folder again, or "Check for new", has only
the files chosen that weren't downloaded before, even when those were moved away. See [PLAN.md](PLAN.md)
for what comes next.

Links can be given a name, like `my-show`: their files go in a folder called that, in the place of the site's
own folder. Names have only lowercase letters, numbers and single dashes, and several links can have the same one.

## Run it

Install Blood, Node, pnpm, just and watchexec, and:

```sh
just install  # once
just dev
```

- Web UI: http://localhost:8090
- JSON API: http://localhost:8090/api/downloads, all of it is in `server/routes/api.blood`
- MCP (Streamable HTTP): http://localhost:8090/mcp

There is no login: only let computers you trust reach it. It listens on this computer only, unless
`DOWNLOADER_HOST` is set.

```sh
curl http://localhost:8090/api/downloads --json '{"links": ["https://mega.nz/folder/ID#KEY"]}'
```

That only lists the files. `POST /api/downloads/ID/choose` with `{"files": [1, 2]}` downloads those, and
`"start": true` next to `links` downloads everything new without asking.

In both, `"folder": "my-show"` is the name.

## Click'n'Load

Some pages have a button that gives their links to a download manager on the same computer. To have it send them
to downloader, also when that runs somewhere else:

1. Install a userscript extension in the browser, like Tampermonkey or Violentmonkey.
2. Open `/clicknload.user.js` at the address of downloader, and install it.

The button then opens downloader with the links and the name filled in, and nothing is downloaded until you
choose the files. The script runs on every page, but only acts on those buttons. downloader has to be opened
with HTTPS or on `localhost` for buttons that send their links encrypted, which are most of them.

downloader doesn't open such pages itself: captchas and other checks are for you, in the browser.

## Settings

Environment variables, which `just` also reads from a `.env` file:

| Variable | Default | What it is |
| --- | --- | --- |
| `DOWNLOADER_HOST` | `127.0.0.1` | The address to listen on |
| `DOWNLOADER_PORT` | `8090` | The port |
| `DOWNLOADER_DIR` | `../data/downloads` | Where the files go |
| `DOWNLOADER_DATABASE` | `../data/downloader.db` | The SQLite file that remembers what was added and downloaded |
| `DOWNLOADER_WEB` | `../web/dist` | The folder with the built web client |
| `DOWNLOADER_GDRIVE_API_KEY` | *(unset)* | Optional Google Drive API v3 key for listing and downloading Drive links; public endpoints are used when unset |

Moving files away or changing `DOWNLOADER_DIR` later is fine: a finished file is recognized by what the
site calls it, not by where it is.

## Docker

```sh
docker build -t downloader .
docker run -p 8080:8080 -v ./data:/data -v ~/Downloads:/downloads downloader
```

- `/data` has the database, and `/downloads` the files. A file that isn't finished is in
  `/downloads/.incomplete`.
- It runs as user 1000, which has to be able to write to both.
- Run only one with the same `/data`.
- In Kubernetes, a Service named `downloader` sets `DOWNLOADER_PORT` to something that isn't a port: use
  `enableServiceLinks: false`.

`.github/workflows/image.yml` tests and builds the image, and publishes it from `main`.
`scripts/container-smoke.sh IMAGE` checks a built one.
