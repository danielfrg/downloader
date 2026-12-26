# bdownloader: the server and the web client in one image.

FROM node:26-trixie-slim@sha256:a74d637856659a6f5bb7e8e815a0c9c0be1901711ae0d0279c1e8a53e8d0c27e AS web
WORKDIR /src
RUN npm install --global pnpm@10.28.0
COPY web/package.json web/pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY web/ ./
RUN pnpm check && pnpm build

FROM debian:trixie-slim@sha256:faa19aad47c2bab02ff384beff2e98af8a452d6a089015a639b502e123d48979 AS build
ARG TARGETARCH
RUN apt-get update \
    && apt-get install --yes --no-install-recommends ca-certificates clang curl git libc6-dev lld \
    && rm -rf /var/lib/apt/lists/*
RUN set -eu; \
    version=0.0.19; \
    case "$TARGETARCH" in \
        amd64) arch=x86_64; sum=1ed9c1a22f26a5de04901a0cd2ac4e5dc86fc74dc1151231d30cc01f88a1b9c8 ;; \
        arm64) arch=arm64; sum=248d179c4d42c238a05ab8508b5de2c9ee32782290532274e8056393e46d1e90 ;; \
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
RUN blood build -o bdownloader

# `docker build --target test .` runs the tests on Linux.
FROM build AS test
RUN blood test && blood check

FROM debian:trixie-slim@sha256:faa19aad47c2bab02ff384beff2e98af8a452d6a089015a639b502e123d48979
# ca-certificates: what the certificates of the download sites are checked with.
RUN apt-get update \
    && apt-get install --yes --no-install-recommends ca-certificates curl libstdc++6 tzdata \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --uid 1000 --create-home bdownloader \
    && install --directory --owner bdownloader /data /downloads
COPY --from=web /src/dist/ /app/web/
COPY --from=build /src/server/bdownloader /app/
ENV BDOWNLOADER_DATABASE=/data/bdownloader.db \
    BDOWNLOADER_DIR=/downloads \
    BDOWNLOADER_HOST=0.0.0.0 \
    BDOWNLOADER_PORT=8080 \
    BDOWNLOADER_WEB=/app/web
ARG VCS_REF
LABEL org.opencontainers.image.source="https://github.com/danielfrg/bdownloader" \
      org.opencontainers.image.revision=$VCS_REF
WORKDIR /app
EXPOSE 8080
USER bdownloader
ENTRYPOINT ["/app/bdownloader"]
