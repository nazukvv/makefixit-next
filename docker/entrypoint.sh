#!/bin/sh
# Точка входа контейнера: сначала миграции, потом приложение.
#
# Миграции идемпотентны: `prisma migrate deploy` применяет только те, что ещё
# не записаны в таблицу _prisma_migrations, поэтому повторный старт безопасен.
# Если миграция упала, контейнер завершится с ошибкой и не начнёт отдавать
# трафик со схемой, которая не совпадает с кодом.
#
# RUN_MIGRATIONS=false отключает шаг: так делают, когда миграции запускает
# отдельный job, а реплик приложения несколько.
set -eu

log() { echo "[entrypoint] $*"; }

if [ "${RUN_MIGRATIONS:-true}" = "true" ]; then
  log "applying database migrations"
  cd /app/migrate
  ./node_modules/.bin/prisma migrate deploy --config prisma7.config.ts
  cd /app
  log "migrations applied"
else
  log "RUN_MIGRATIONS=${RUN_MIGRATIONS}, skipping migrations"
fi

log "starting: $*"
# exec: приложение заменяет shell и само получает SIGTERM при остановке
exec "$@"
