set dotenv-load := true

default:
    @just --list

# Install the server and web client dependencies
install:
    cd server && blood pkg fetch
    cd web && pnpm install --frozen-lockfile

# Server and web client, both updating on changes (just dev 9000 for another port)
dev port="8090":
    #!/usr/bin/env bash
    trap 'kill $(jobs -p) 2>/dev/null; wait' EXIT
    trap 'exit 0' INT TERM
    (cd web && exec node_modules/.bin/vite --clearScreen false --logLevel warn) &
    cd server
    DOWNLOADER_PORT={{port}} DOWNLOADER_VITE=http://localhost:5190 \
        watchexec --restart --exts blood -- blood run &
    # Stop both when one stops.
    while [ "$(jobs -pr | wc -l)" -eq 2 ]; do sleep 0.5; done

# Run the tests
test:
    cd server && blood test

# Everything: tests, type checks and lint
check:
    cd server && blood test
    cd server && blood check
    cd server && blood lint
    cd web && pnpm check

# Build the web client (web/dist) and the server (server/downloader)
build:
    cd web && pnpm build
    cd server && blood build -o downloader

# Point vial dep at a local checkout for dev
vial-local path="../vial":
    #!/usr/bin/env bash
    set -euo pipefail
    abs=$(cd "{{path}}" && pwd)
    tmp=$(mktemp)
    trap 'rm -f "$tmp"' EXIT
    sed "s|\(Dep { name: \"vial\", source: \.Git { url: \"\)[^\"]*\"|\1file://$abs\"|" server/package.blood > "$tmp"
    mv "$tmp" server/package.blood
    cd server && blood pkg lock && blood pkg update vial

# Point vial dep to GitHub main
vial-remote:
    #!/usr/bin/env bash
    set -euo pipefail
    tmp=$(mktemp)
    trap 'rm -f "$tmp"' EXIT
    sed 's|\(Dep { name: "vial", source: \.Git { url: "\)[^"]*"|\1https://github.com/danielfrg/vial.git"|' server/package.blood > "$tmp"
    mv "$tmp" server/package.blood
    cd server && blood pkg lock && blood pkg update vial

# Pull the latest vial commit from its configured source
vial-update:
    cd server && blood pkg update vial
