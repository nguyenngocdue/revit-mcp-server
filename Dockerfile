# ── Build stage ──────────────────────────────────────────────────────────────
FROM node:20-bookworm-slim AS builder

RUN corepack enable

WORKDIR /app

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY tsconfig.json ./
COPY src ./src
RUN pnpm build

# ── Production stage ──────────────────────────────────────────────────────────
FROM node:20-bookworm-slim AS runner

RUN corepack enable

WORKDIR /app

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile --prod

COPY --from=builder /app/build ./build
COPY views ./views
# KB package (public/kb) — keep ARG so layer rebuilds when version bumps
ARG SHOP_DRAWING_KB_VERSION=1.1.0
COPY public ./public
RUN test -f /app/public/kb/active.json \
  && test -f /app/public/kb/winslow-precast/${SHOP_DRAWING_KB_VERSION}.zip \
  && ls -la /app/public/kb/winslow-precast/

ENV NODE_ENV=production
ENV MCP_TRANSPORT=http
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

EXPOSE 3000

CMD ["node", "build/index.js"]
