#!/bin/sh
# Ночной бэкап: дамп базы + архив загруженных файлов, хранится KEEP_DAYS дней.
#
#   crontab: 15 3 * * * /opt/makefixit/backup.sh >> /opt/makefixit/backups/backup.log 2>&1
#
# Бэкап на том же сервере спасает от ошибок (удалил не то, сломал миграцией),
# но не от потери сервера. Копию нужно регулярно уносить наружу.
#
# Восстановление базы:
#   docker compose exec -T db sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists' < backups/db_<дата>.dump
set -eu

cd "$(dirname "$0")"
DEST="${BACKUP_DIR:-$PWD/backups}"
KEEP_DAYS="${KEEP_DAYS:-14}"
TS="$(date +%F_%H%M)"

umask 077
mkdir -p "$DEST"

# Формат custom: сжатый, восстанавливается выборочно через pg_restore.
# Пишем во временный файл, чтобы оборванный дамп не выглядел готовым.
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom' > "$DEST/db_$TS.dump.part"
mv "$DEST/db_$TS.dump.part" "$DEST/db_$TS.dump"

docker run --rm --user "$(id -u):$(id -g)" -v makefixit_uploads:/uploads:ro -v "$DEST":/backup alpine:3 \
  tar czf "/backup/uploads_$TS.tar.gz" -C /uploads .

find "$DEST" -maxdepth 1 -type f \( -name 'db_*.dump' -o -name 'uploads_*.tar.gz' \) -mtime +"$KEEP_DAYS" -delete

echo "$(date -Is) ok: db_$TS.dump ($(du -h "$DEST/db_$TS.dump" | cut -f1)), uploads_$TS.tar.gz"
