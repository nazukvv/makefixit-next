#!/usr/bin/env bash
# Запуск npm-скрипта с этого компьютера против базы на сервере.
#
#   DEPLOY_HOST=ubuntu@1.2.3.4 deploy/remote-db.sh db:seed
#   DEPLOY_HOST=ubuntu@1.2.3.4 deploy/remote-db.sh admin:create
#
# У базы нет опубликованных портов. Скрипт открывает SSH-туннель прямо на IP
# контейнера во внутренней сети Docker и закрывает его по завершении.
# Пароль базы читается с сервера и никуда не выводится; пароль администратора
# вводится скрыто.
set -euo pipefail

HOST="${DEPLOY_HOST:?задайте DEPLOY_HOST, например ubuntu@1.2.3.4}"
KEY="${DEPLOY_KEY:-$HOME/.ssh/oracle.key}"
DIR="${DEPLOY_DIR:-/opt/makefixit}"
PORT="${LOCAL_PORT:-15432}"
CMD="${1:?укажите npm-скрипт: db:seed или admin:create}"

cd "$(dirname "$0")/.."

remote() { ssh -i "$KEY" -o BatchMode=yes "$HOST" "$@"; }

DB_IP="$(remote "docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' makefixit-db-1")"
ENV_LINES="$(remote "grep -E '^POSTGRES_(USER|PASSWORD|DB)=' '$DIR/.env'")"
get() { printf '%s\n' "$ENV_LINES" | sed -n "s/^$1=//p"; }
PG_USER="$(get POSTGRES_USER)"; PG_USER="${PG_USER:-makefixit}"
PG_DB="$(get POSTGRES_DB)"; PG_DB="${PG_DB:-makefixit}"
PG_PASSWORD="$(get POSTGRES_PASSWORD)"

ssh -i "$KEY" -o BatchMode=yes -o ExitOnForwardFailure=yes -N -L "$PORT:$DB_IP:5432" "$HOST" &
TUNNEL=$!
trap 'kill "$TUNNEL" 2>/dev/null || true' EXIT

for _ in $(seq 1 20); do
  (exec 3<>"/dev/tcp/127.0.0.1/$PORT") 2>/dev/null && break
  sleep 0.5
done

if [ "$CMD" = "admin:create" ]; then
  read -rp "Email администратора: " ADMIN_EMAIL
  read -rsp "Пароль (от 10 символов): " ADMIN_PASSWORD; echo
  export ADMIN_EMAIL ADMIN_PASSWORD
fi

DATABASE_URL="postgresql://$PG_USER:$PG_PASSWORD@127.0.0.1:$PORT/$PG_DB" npm run "$CMD"
