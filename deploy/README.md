# Деплой на свой сервер

Продакшен makefixit.cz работает на одном VPS (Oracle Cloud, Ampere A1, arm64,
Ubuntu 24.04) в Docker Compose. Схема:

```
интернет ──▶ Caddy :80/:443 ──(сеть web)──▶ app :3000 ──(сеть backend)──▶ db :5432
              HTTPS, HTTP/3                  образ из GHCR               PostgreSQL 16
```

| Файл | Зачем |
|---|---|
| `compose.yml` | Сервисы, сети, тома, лимиты памяти |
| `Caddyfile` | HTTPS (Let's Encrypt автоматически), редирект www → голый домен |
| `.env.example` | Домен, тег образа, пароль базы → на сервере `.env` |
| `app.env.example` | Секреты приложения → на сервере `app.env` |
| `backup.sh` | Ночной дамп базы и архив загрузок |
| `remote-db.sh` | Seed и создание админа с рабочей машины через SSH-туннель |

Решения:

- **Образ не собирается на сервере.** CI собирает, тестирует и сканирует его,
  сервер только скачивает. На сервере нет исходников и инструментов сборки.
- **Деплой по тегу `sha-<коммит>`, а не `latest`.** Видно, какая версия запущена;
  откат — смена одной строки.
- **Порты опубликованы только у Caddy.** Опубликованные порты Docker обходят
  правила `iptables` в цепочке INPUT, поэтому база и приложение не публикуются
  вовсе, а не «закрываются файрволом».
- **Две сети.** Caddy не может обратиться к базе напрямую.
- **Лимиты памяти** (768/512/128 МБ): на сервере живут и другие сервисы.

## Подготовка сервера (один раз)

1. Docker Engine из официального репозитория Docker и пользователь в группе
   `docker`. Группа `docker` фактически даёт права root; на сервере с одним
   администратором это приемлемо.
2. `/etc/docker/daemon.json`: ротация логов и `live-restore`:
   ```json
   { "log-driver": "json-file", "log-opts": { "max-size": "10m", "max-file": "3" }, "live-restore": true }
   ```
3. Порты 80/tcp, 443/tcp и 443/udp открываются **в двух местах**:
   - в облаке: Security List подсети (Oracle) / Security Group (AWS) и т. п.;
   - на хосте: в образах Oracle Ubuntu `iptables` пропускает только 22.
     Правила добавляются в `/etc/iptables/rules.v4` перед строкой
     `-A INPUT -j REJECT` и применяются через `iptables -I INPUT ...`.
4. DNS: `A` для домена на IP сервера, `www` — `CNAME` на домен. Записей `AAAA`
   на старый хостинг остаться не должно: Let's Encrypt проверяет IPv6 первым.

## Первый запуск

```bash
sudo install -d -o "$USER" -m 750 /opt/makefixit && cd /opt/makefixit
# скопировать сюда compose.yml, Caddyfile, backup.sh
cp .env.example .env         # SITE_DOMAIN, APP_TAG, POSTGRES_PASSWORD=$(openssl rand -hex 24)
cp app.env.example app.env   # AUTH_SECRET=$(openssl rand -base64 32), ключи почты
chmod 600 .env app.env

# GHCR приватный: токен GitHub только с правом read:packages
docker login ghcr.io -u <github-user>

docker compose up -d
```

Миграции применяются при старте контейнера приложения. Caddy выпускает
сертификаты сам, как только DNS указывает на сервер.

Контент и администратор (с рабочей машины, из корня репозитория):

```bash
DEPLOY_HOST=ubuntu@<ip> deploy/remote-db.sh db:seed
DEPLOY_HOST=ubuntu@<ip> deploy/remote-db.sh admin:create   # спросит email и пароль
```

## Обновление и откат

```bash
cd /opt/makefixit
sed -i 's/^APP_TAG=.*/APP_TAG=sha-1a2b3c4/' .env   # тег из GHCR / вкладки Actions
docker compose pull app && docker compose up -d app
curl -s https://makefixit.cz/api/health             # version и commit — новые
```

Откат — то же самое с предыдущим тегом. Миграции Prisma только добавляются,
поэтому старый образ работает с новой схемой, если миграция не удаляла
столбцы.

## Бэкапы

```bash
crontab -e
15 3 * * * /opt/makefixit/backup.sh >> /opt/makefixit/backups/backup.log 2>&1
```

`backup.sh` хранит 14 дней дампов (`pg_dump --format=custom`) и архивов
загрузок в `/opt/makefixit/backups`. Это защита от ошибок, но не от потери
сервера: копии нужно уносить за его пределы. Восстановление проверено
на временной базе:

```bash
docker compose exec -T db sh -c 'createdb -U "$POSTGRES_USER" restore_test && pg_restore -U "$POSTGRES_USER" -d restore_test --no-owner' < backups/db_<дата>.dump
```

## Диагностика

```bash
docker compose ps                    # статус и healthcheck
docker compose logs -f app           # логи приложения
docker compose logs caddy | grep -i certificate
docker stats --no-stream             # память против лимитов
```
