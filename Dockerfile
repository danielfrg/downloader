# downloader: the server and the web client in one image.

FROM node:26-trixie-slim@sha256:a74d637856659a6f5bb7e8e815a0c9c0be1901711ae0d0279c1e8a53e8d0c27e AS web
WORKDIR /src
RUN npm install --global pnpm@10.28.0
COPY web/package.json web/pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY web/ ./
RUN pnpm check && pnpm build

FROM debian:trixie-slim@sha256:faa19aad47c2bab02ff384beff2e98af8a452d6a089015a639b502e123d48979 AS source
ARG TARGETARCH
RUN apt-get update \
    && apt-get install --yes --no-install-recommends ca-certificates clang curl git libc6-dev lld \
    && rm -rf /var/lib/apt/lists/*
RUN set -eu; \
    version=0.0.24; \
    case "$TARGETARCH" in \
        amd64) arch=x86_64; sum=e17a873659d8efbc8b772a50fdfda5d4caa34918f03d69b7bbc519028aceda94 ;; \
        arm64) arch=arm64; sum=668b100fa33ad18a6ecd06977bf758c0c24eccdcdf2ea8f813d37d83c7f483d9 ;; \
    esac; \
    curl --fail --silent --show-error --location --output /tmp/blood.tar.gz \
        "https://github.com/anomalyco/blood/releases/download/v$version/blood-$version-linux-$arch.tar.gz"; \
    echo "$sum  /tmp/blood.tar.gz" | sha256sum --check; \
    mkdir /opt/blood; \
    tar --extract --file /tmp/blood.tar.gz --directory /opt/blood --no-same-owner; \
    rm /tmp/blood.tar.gz
ENV PATH="/opt/blood:$PATH"
WORKDIR /src/server
COPY server/package.blood server/package.lock ./
RUN blood pkg fetch
COPY server/ ./

FROM source AS build
RUN blood build -o downloader

# `docker build --target test .` runs the tests on Linux. Not after `build`: Blood can't move a cache that is in
# another layer.
FROM source AS test
RUN blood test && blood check

FROM debian:trixie-slim@sha256:faa19aad47c2bab02ff384beff2e98af8a452d6a089015a639b502e123d48979
# ca-certificates: what the certificates of the download sites are checked with.
RUN apt-get update \
    && apt-get install --yes --no-install-recommends ca-certificates curl libstdc++6 tzdata \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --uid 1000 --create-home downloader \
    && install --directory --owner downloader /data /downloads
COPY --from=web /src/dist/ /app/web/
COPY --from=build /src/server/downloader /app/
ENV DOWNLOADER_DATABASE=/data/downloader.db \
    DOWNLOADER_DIR=/downloads \
    DOWNLOADER_HOST=0.0.0.0 \
    DOWNLOADER_PORT=8080 \
    DOWNLOADER_WEB=/app/web
ARG VCS_REF
LABEL org.opencontainers.image.source="https://github.com/danielfrg/downloader" \
      org.opencontainers.image.revision=$VCS_REF
WORKDIR /app
EXPOSE 8080
USER downloader
ENTRYPOINT ["/app/downloader"]
