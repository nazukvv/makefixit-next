# syntax=docker/dockerfile:1

# ============================================================
#  MakeFixIt — образ продакшен-сервера
#
#  Стадии:
#    base      — общий Node 24 на Alpine
#    deps      — все зависимости по lock-файлу (кэшируется отдельно от кода)
#    builder   — prisma generate + next build → .next/standalone
#    migrator  — только Prisma CLI для `migrate deploy`
#    tools     — builder с исходниками: админ, сид, отладка (не для продакшена)
#    runner    — финальный образ: standalone + static + public + migrate
#
#  Сборка:
#    docker build -t makefixit \
#      --build-arg APP_VERSION=0.1.0 \
#      --build-arg GIT_COMMIT=$(git rev-parse --short HEAD) .
# ============================================================

ARG NODE_VERSION=24

# ---------- base ----------
FROM node:${NODE_VERSION}-alpine AS base
ENV NEXT_TELEMETRY_DISABLED=1 \
    CHECKPOINT_DISABLE=1 \
    PRISMA_HIDE_UPDATE_MESSAGE=1
WORKDIR /app

# ---------- deps ----------
FROM base AS deps
# Слой зависит только от lock-файла и схемы: правки в src/ его не сбрасывают.
# Схема и конфиг Prisma нужны уже здесь — postinstall запускает prisma generate.
COPY package.json package-lock.json prisma7.config.ts ./
COPY prisma ./prisma
RUN --mount=type=cache,target=/root/.npm \
    npm ci --no-audit --no-fund

# ---------- builder ----------
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# NEXT_PUBLIC_* вшиваются в сборку и в рантайме уже не меняются.
# Это публичные значения, не секреты: адрес сайта и site key капчи.
ARG NEXT_PUBLIC_SITE_URL=http://localhost:3000
ARG NEXT_PUBLIC_TURNSTILE_SITE_KEY=""
ENV NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL} \
    NEXT_PUBLIC_TURNSTILE_SITE_KEY=${NEXT_PUBLIC_TURNSTILE_SITE_KEY}

RUN npm run build

# ---------- migrator ----------
FROM base AS migrator
WORKDIR /migrate
# У CLI миграций свой lock-файл: установка детерминирована, а Dependabot и
# сканер видят его зависимости. Версия prisma обязана совпадать с приложением —
# иначе CLI и клиент разъедутся, поэтому сборка проверяет это и падает.
COPY docker/migrate/package.json docker/migrate/package-lock.json ./
COPY package-lock.json /tmp/app-lock.json
RUN --mount=type=cache,target=/root/.npm \
    npm ci --no-audit --no-fund --omit=dev && \
    node -e "const app=require('/tmp/app-lock.json').packages['node_modules/prisma'].version, \
                   cli=require('./node_modules/prisma/package.json').version; \
             if (app!==cli) { console.error('prisma mismatch: app '+app+', migrate '+cli+'. Update docker/migrate.'); process.exit(1) }" && \
    rm /tmp/app-lock.json package.json package-lock.json && \
    # CLI тянет Studio и встроенный Postgres для `prisma dev`. Для migrate deploy
    # не нужны: встроенная база, React для Studio и WASM для других СУБД.
    # Studio-core, effect и fast-check CLI грузит при старте — их оставляем.
    rm -rf node_modules/@electric-sql node_modules/react node_modules/react-dom \
           node_modules/@visx node_modules/elkjs node_modules/@prisma/streams-local \
           node_modules/mysql2 && \
    find node_modules/prisma/build \( -name '*cockroachdb*' -o -name '*mysql*' -o -name '*sqlite*' -o -name '*sqlserver*' \) -delete
COPY prisma7.config.ts ./
COPY prisma/schema.prisma ./prisma/schema.prisma
COPY prisma/migrations ./prisma/migrations

# ---------- tools ----------
# Для разовых задач через docker compose run: создать админа, засеять базу.
# Содержит dev-зависимости и исходники, поэтому в продакшен не выкатывается.
FROM builder AS tools
CMD ["sh"]

# ---------- runner ----------
FROM base AS runner
ENV NODE_ENV=production \
    PORT=3000 \
    # Docker кладёт в HOSTNAME id контейнера, а standalone-сервер Next слушает
    # именно этот адрес. 0.0.0.0 — слушать все интерфейсы контейнера.
    HOSTNAME=0.0.0.0 \
    UPLOAD_DIR=/app/uploads

# tini — PID 1: пробрасывает сигналы и собирает зомби-процессы.
# npm и corepack в рантайме не нужны. Места это не освобождает (файлы остаются
# в базовом слое), но сканер смотрит на итоговую файловую систему — и не видит
# CVE из их зависимостей, а атакующий не получает пакетный менеджер.
# apk upgrade подтягивает исправления ОС, вышедшие после сборки базового образа.
RUN apk upgrade --no-cache && \
    apk add --no-cache tini && \
    rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
           /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack

# Пользователь node (uid 1000) уже есть в официальном образе
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public
COPY --from=migrator --chown=node:node /migrate ./migrate
COPY --chmod=755 docker/entrypoint.sh /usr/local/bin/docker-entrypoint

# Каталог загрузок: том монтируется поверх, права уже у node
RUN mkdir -p /app/uploads && chown node:node /app/uploads
VOLUME ["/app/uploads"]

# Версия и коммит — для /api/health. Объявлены в конце, чтобы новый коммит
# не сбрасывал кэш слоёв выше.
ARG APP_VERSION=dev
ARG GIT_COMMIT=unknown
ENV APP_VERSION=${APP_VERSION} \
    GIT_COMMIT=${GIT_COMMIT}

LABEL org.opencontainers.image.title="makefixit" \
      org.opencontainers.image.source="https://github.com/nazukvv/makefixit-next" \
      org.opencontainers.image.version="${APP_VERSION}" \
      org.opencontainers.image.revision="${GIT_COMMIT}"

# Числовой uid, а не имя: Kubernetes с runAsNonRoot проверяет именно число
USER 1000:1000
EXPOSE 3000

# start-period даёт время на миграции при первом старте.
# wget сам возвращает ненулевой код при ошибке или ответе 5xx.
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
    CMD ["wget", "-q", "-O", "/dev/null", "http://127.0.0.1:3000/api/health"]

ENTRYPOINT ["/sbin/tini", "--", "docker-entrypoint"]
CMD ["node", "server.js"]
