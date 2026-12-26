#!/usr/bin/env bash
# Checks that a built image works: container-smoke.sh IMAGE
# Downloads nothing.
set -euo pipefail

image=$1
name=bdownloader-smoke-$$
trap 'docker rm --force "$name" >/dev/null 2>&1 || true' EXIT

docker run --detach --name "$name" --publish 127.0.0.1::8080 "$image" >/dev/null
address=http://$(docker port "$name" 8080/tcp)
for _ in $(seq 30); do
    curl --fail --silent "$address/healthz" >/dev/null && break
    sleep 1
done
curl --fail --silent --show-error "$address/healthz" >/dev/null || { docker logs "$name"; exit 1; }
page=$(curl --fail --silent --show-error "$address/")
grep -q 'Downloads/Index' <<<"$page" || { echo "the page doesn't show the downloads"; exit 1; }
script=$(grep -o -m 1 '/assets/[^"]*\.js' <<<"$page")
script=${script%%$'\n'*}
curl --fail --silent --show-error --output /dev/null "$address$script"
curl --fail --silent --show-error "$address/api/status" >/dev/null
grep -q "$address" <<<"$(curl --fail --silent --show-error "$address/clicknload.user.js")" || { echo "the browser script has the wrong address"; exit 1; }
echo "ok: the server"

# The database is written where the image says, by a user that isn't root.
docker exec "$name" sh -c 'test -s /data/bdownloader.db && test -w /downloads && test "$(id -u)" = 1000'
echo "ok: the database and the downloads folder"

docker stop --time 10 "$name" >/dev/null
code=$(docker inspect --format '{{.State.ExitCode}}' "$name")
[ "$code" = 0 ] || { echo "stopped with $code"; docker logs "$name"; exit 1; }
echo "ok: it stops"
