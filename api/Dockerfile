# syntax=docker/dockerfile:1
# Build from the repository root (npm workspaces share one lockfile):
#   docker build -f api/Dockerfile --target runtime -t blog-api .
#   docker build -f api/Dockerfile --target migrate -t blog-migrate .

FROM node:24-slim AS base
WORKDIR /app

FROM base AS build
# OpenSSL for the Prisma CLI.
RUN apt-get update && apt-get install -y --no-install-recommends openssl \
  && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json tsconfig.base.json ./
COPY shared/package.json shared/
COPY api/package.json api/
COPY web/package.json web/
# --ignore-scripts: the root `prepare` (git hooks) has no place in an image.
RUN npm ci --ignore-scripts --workspace @blog/shared --workspace @blog/api
COPY shared shared
COPY api api
RUN npm run prisma:generate -w @blog/api \
  && npm run build -w @blog/shared \
  && npm run build -w @blog/api

# One-shot: applies pending migrations, with the Prisma CLI from the build stage.
FROM build AS migrate
WORKDIR /app/api
USER node
CMD ["npm", "run", "prisma:deploy"]

# --omit=optional: the Prisma CLI and TypeScript are optional peers of @prisma/client
# and would triple the image size.
FROM base AS prod-deps
COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY api/package.json api/
COPY web/package.json web/
RUN npm ci --omit=dev --omit=optional --ignore-scripts --workspace @blog/api

FROM base AS runtime
ENV NODE_ENV=production
COPY --from=prod-deps /app/node_modules node_modules
COPY --from=build /app/shared/package.json shared/
COPY --from=build /app/shared/dist shared/dist
COPY --from=build /app/api/package.json api/
COPY --from=build /app/api/dist api/dist
WORKDIR /app/api
USER node
EXPOSE 4000
# node:slim has no curl, so Node's fetch does the probe.
HEALTHCHECK --interval=10s --timeout=5s --start-period=20s --retries=5 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:' + process.env.PORT + '/ready').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "dist/main.js"]
