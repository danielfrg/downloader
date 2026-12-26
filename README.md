# bdownloader

A self-hosted download manager written in Blood, with a web UI, a JSON API and an MCP endpoint.

It downloads files and folders from Mega. Adding a link shows its files, and nothing is
downloaded until you choose some. Adding a folder again, or "Check for new", has only the files chosen that
weren't downloaded before, even when those were moved away. See [PLAN.md](PLAN.md) for what
comes next.

Links can be given a name, like `my-show`: their files go in a folder called that, in the place of Mega's own
folder. Names have only lowercase letters, numbers and single dashes, and several links can have the same one.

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
`BDOWNLOADER_HOST` is set.

```sh
curl http://localhost:8090/api/downloads --json '{"links": ["https://mega.nz/folder/ID#KEY"]}'
```

That only lists the files. `POST /api/downloads/ID/choose` with `{"files": [1, 2]}` downloads those, and
`"start": true` next to `links` downloads everything new without asking.

In both, `"folder": "my-show"` is the name.

## Click'n'Load

Some pages have a button that gives their links to a download manager on the same computer. To have it send them
to bdownloader, also when that runs somewhere else:

1. Install a userscript extension in the browser, like Tampermonkey or Violentmonkey.
2. Open `/clicknload.user.js` at the address of bdownloader, and install it.

The button then opens bdownloader with the links and the name filled in, and nothing is downloaded until you
choose the files. The script runs on every page, but only acts on those buttons. bdownloader has to be opened
with HTTPS or on `localhost` for buttons that send their links encrypted, which are most of them.

bdownloader doesn't open such pages itself: captchas and other checks are for you, in the browser.

## Settings

Environment variables, which `just` also reads from a `.env` file:

| Variable | Default | What it is |
| --- | --- | --- |
| `BDOWNLOADER_HOST` | `127.0.0.1` | The address to listen on |
| `BDOWNLOADER_PORT` | `8090` | The port |
| `BDOWNLOADER_DIR` | `../data/downloads` | Where the files go |
| `BDOWNLOADER_DATABASE` | `../data/bdownloader.db` | The SQLite file that remembers what was added and downloaded |
| `BDOWNLOADER_WEB` | `../web/dist` | The folder with the built web client |

Moving files away or changing `BDOWNLOADER_DIR` later is fine: a finished file is recognized by what the
site calls it, not by where it is.

## Docker

```sh
docker build -t bdownloader .
docker run -p 8080:8080 -v ./data:/data -v ~/Downloads:/downloads bdownloader
```

- `/data` has the database, and `/downloads` the files. A file that isn't finished is in
  `/downloads/.incomplete`.
- It runs as user 1000, which has to be able to write to both.
- Run only one with the same `/data`.
- In Kubernetes, a Service named `bdownloader` sets `BDOWNLOADER_PORT` to something that isn't a port: use
  `enableServiceLinks: false`.

`.github/workflows/image.yml` tests and builds the image, and publishes it from `main`.
`scripts/container-smoke.sh IMAGE` checks a built one.
