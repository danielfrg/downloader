# bdownloader

A self-hosted download manager written in Blood, with a web UI, a JSON API and an MCP endpoint.

It is at the very beginning: it says hello, and doesn't download anything yet. See [PLAN.md](PLAN.md).

## Run it

Install Blood, Node, pnpm, just and watchexec, and:

```sh
just install  # once
just dev
```

- Web UI: http://localhost:8090
- JSON API: http://localhost:8090/api/status
- MCP (Streamable HTTP): http://localhost:8090/mcp

There is no login: only let computers you trust reach it. It listens on this computer only, unless
`BDOWNLOADER_HOST` is set.

## Settings

Environment variables, which `just` also reads from a `.env` file:

| Variable | Default | What it is |
| --- | --- | --- |
| `BDOWNLOADER_HOST` | `127.0.0.1` | The address to listen on |
| `BDOWNLOADER_PORT` | `8090` | The port |
| `BDOWNLOADER_WEB` | `../web/dist` | The folder with the built web client |
