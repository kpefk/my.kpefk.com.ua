# syntax=docker/dockerfile:1.7
#
# Production image для my.kpefk.com.ua (Next.js 16, output: 'standalone').
#
# Стадії: bun → base → deps (bun install) → build (next build) → runtime
# (node + .next/standalone, non-root, tini).
#
# Режим: Node-сервер (`server.js`), а не статичний export — застосунок
# використовує оптимізацію next/image і динамічні маршрути без
# generateStaticParams, тож потребує сервера.
#
# Змінні NEXT_PUBLIC_* і GOOGLE_SITE_VERIFICATION читаються ПІД ЧАС ЗБІРКИ
# (інлайняться в bundle / пререндерену metadata) → передаються як build args.
# У Dokploy: Application → Environment → Build-time Arguments. Зміна = rebuild.

ARG NODE_IMAGE=node:24.21.0-bookworm-slim
ARG BUN_IMAGE=oven/bun:1.3.10

FROM ${BUN_IMAGE} AS bun

FROM ${NODE_IMAGE} AS base
COPY --from=bun /usr/local/bin/bun /usr/local/bin/bun
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# ── deps ──
FROM base AS deps
COPY package.json bun.lock ./
RUN --mount=type=cache,target=/root/.bun/install/cache \
	bun install --frozen-lockfile

# ── build ──
FROM deps AS build
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_RECAPTCHA_SITE_KEY=""
ARG GOOGLE_SITE_VERIFICATION=""
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL} \
	NEXT_PUBLIC_RECAPTCHA_SITE_KEY=${NEXT_PUBLIC_RECAPTCHA_SITE_KEY} \
	GOOGLE_SITE_VERIFICATION=${GOOGLE_SITE_VERIFICATION}
# Без API URL bundle мовчки звертався б до http://localhost:4000 — краще
# впасти на збірці, ніж задеплоїти непрацюючий фронтенд.
RUN test -n "${NEXT_PUBLIC_API_URL}" \
	|| { echo "ERROR: build arg NEXT_PUBLIC_API_URL is required (e.g. https://backend.kpefk.com.ua)" >&2; exit 1; }
COPY . .
# next/font/google завантажує шрифти під час збірки — потрібен доступ до мережі.
RUN bun run build

# ── runtime ──
FROM ${NODE_IMAGE} AS runtime
# tini — PID 1: коректна доставка SIGTERM і reaping дочірніх процесів.
RUN apt-get update \
	&& apt-get install -y --no-install-recommends tini \
	&& rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production \
	NEXT_TELEMETRY_DISABLED=1 \
	PORT=3000 \
	HOSTNAME=0.0.0.0

WORKDIR /app
# .next/cache (оптимізовані зображення) має бути доступним для запису non-root.
RUN mkdir .next && chown node:node .next

COPY --from=build --chown=node:node /app/public ./public
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static

USER node

EXPOSE 3000

HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=4 \
	CMD ["node", "-e", "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/healthz').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]

ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["node", "server.js"]
