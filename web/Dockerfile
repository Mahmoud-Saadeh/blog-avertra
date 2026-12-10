# syntax=docker/dockerfile:1
# Build from the repository root (npm workspaces share one lockfile):
#   docker build -f web/Dockerfile --build-arg API_URL=http://api:4000 -t blog-web .

FROM node:24-slim AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS build
COPY package.json package-lock.json tsconfig.base.json ./
COPY shared/package.json shared/
COPY api/package.json api/
COPY web/package.json web/
RUN npm ci --ignore-scripts --workspace @blog/shared --workspace @blog/web
COPY shared shared
COPY web web
# Where the web server reaches the API. The /api/* rewrite is fixed at build time,
# so this is a build argument; next.config.ts stops the build when it is missing.
ARG API_URL
ENV API_URL=${API_URL}
RUN npm run build -w @blog/shared && npm run build -w @blog/web

# Standalone output: server.js plus only the files it needs, no node_modules install.
FROM base AS runtime
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /app/web/.next/standalone ./
COPY --from=build --chown=node:node /app/web/.next/static web/.next/static
USER node
EXPOSE 3000
CMD ["node", "web/server.js"]
