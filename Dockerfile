FROM node:24.16.0-bookworm-slim AS build
COPY --from=oven/bun:1.4.4 /usr/local/bin/bun /usr/local/bin/bun
RUN corepack enable
WORKDIR /src
COPY . .
RUN CI=true pnpm install --frozen-lockfile
# Releases are tags only, so package.json in git still holds the previous version
ARG VERSION=dev
RUN cd packages/core \
    && if [ "$VERSION" != "dev" ]; then npm pkg set version="$VERSION"; fi \
    && bun scripts/build-binary.ts

FROM debian:bookworm-slim
ARG VERSION=dev
LABEL org.opencontainers.image.title="Heybe" \
      org.opencontainers.image.source="https://github.com/emresandikci/heybe" \
      org.opencontainers.image.licenses="MIT" \
      org.opencontainers.image.version="${VERSION}"
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates tzdata \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --system --create-home --home-dir /heybe --shell /usr/sbin/nologin heybe
COPY --from=build /src/packages/core/dist/heybe /usr/local/bin/heybe
COPY LICENSE THIRD_PARTY_NOTICES.md /usr/share/doc/heybe/
USER heybe
WORKDIR /heybe
RUN mkdir hb_data hb_migrations hb_hooks
VOLUME /heybe/hb_data
EXPOSE 8090
# The image has no curl or wget, so bash opens the socket itself.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD ["bash", "-c", "exec 3<>/dev/tcp/127.0.0.1/8090 && printf 'GET /api/health HTTP/1.0\\r\\nHost: localhost\\r\\n\\r\\n' >&3 && head -n 1 <&3 | grep -q ' 200 '"]
ENTRYPOINT ["heybe"]
CMD ["serve", "--http", "0.0.0.0:8090", "--dir", "/heybe/hb_data"]
