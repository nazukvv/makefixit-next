# MakeFixIt — makefixit.cz

[![CI](https://github.com/nazukvv/makefixit-next/actions/workflows/ci.yml/badge.svg?branch=master)](https://github.com/nazukvv/makefixit-next/actions/workflows/ci.yml)
[![Docker image](https://github.com/nazukvv/makefixit-next/actions/workflows/docker.yml/badge.svg?branch=master)](https://github.com/nazukvv/makefixit-next/actions/workflows/docker.yml)
[![GHCR](https://img.shields.io/badge/ghcr.io-makefixit--next-2496ED?logo=docker&logoColor=white)](https://github.com/nazukvv/makefixit-next/pkgs/container/makefixit-next)

Сайт-визитка IT-мастера в Праге: три языка, заявки с фото, модерируемые отзывы, админ-панель.

**Стек:** Next.js 16 (App Router) · TypeScript · Tailwind 4 + shadcn/ui · PostgreSQL + Prisma 7 · Auth.js v5 · next-intl · Resend · Cloudflare Turnstile.

---

## Быстрый старт

```bash
npm install
npm run db:local     # локальный Postgres без Docker, оставить в отдельном терминале
```

Скопировать порты из вывода `db:local` в `.env` (`DATABASE_URL`, `SHADOW_DATABASE_URL`), затем:

```bash
npm run db:migrate
npm run db:seed
npm run admin:create -- you@example.com "длинный-пароль"
npm run dev
```

Сайт — http://localhost:3000/ru, админка — http://localhost:3000/admin.

`npm run db:local` поднимает Postgres-совместимый сервер силами Prisma. Docker не нужен.

---

## Переменные окружения

| Переменная | Обязательна | Зачем |
|---|---|---|
| `DATABASE_URL` | да | Подключение к Postgres |
| `SHADOW_DATABASE_URL` | только для `db:migrate` | Prisma сверяет миграции на временной базе |
| `AUTH_SECRET` | да | Подпись cookie-сессий. Сгенерировать: `npx auth secret` |
| `NEXT_PUBLIC_SITE_URL` | да | Абсолютные ссылки в sitemap, canonical, письмах |
| `RESEND_API_KEY` | нет | Без неё письма не уходят, а пишутся в лог. Заявка всё равно сохраняется |
| `NOTIFY_EMAIL` | нет | Куда слать уведомления, по умолчанию nazukvv@gmail.com |
| `MAIL_FROM` | нет | Отправитель. Для своего домена — подтвердить его в Resend |
| `TURNSTILE_SITE_KEY` / `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | нет | Пока пусто — виджет не показывается, проверка пропускается |
| `TURNSTILE_SECRET_KEY` | нет | Серверная проверка токена |
| `UPLOAD_DIR` | да на проде | Куда класть фото. На Render — точка монтирования диска |

`.env` в git не попадает. Секреты задаются только в панели Render.

---

## Деплой на Render

1. **Web Service** из GitHub-репозитория.
   - Runtime: **Node**
   - Build Command: `npm ci && npm run db:deploy && npm run build`
   - Start Command: `npm run start`

   `db:deploy` (`prisma migrate deploy`) применяет миграции до сборки — на чистой базе поднимет схему с нуля.

2. **PostgreSQL** — создать инстанс, скопировать *Internal Database URL* в `DATABASE_URL` веб-сервиса.

3. **Persistent Disk** — примонтировать, например, в `/var/data/uploads`, и задать `UPLOAD_DIR=/var/data/uploads`.

4. **Переменные окружения** — по таблице выше. `AUTH_SECRET` сгенерировать, `NEXT_PUBLIC_SITE_URL=https://makefixit.cz`.

5. **Создать администратора** — один раз, через Render Shell:
   ```bash
   npm run admin:create -- you@example.com "длинный-пароль"
   ```
   Пароль в базе хранится только как bcrypt-хэш. Повторный запуск с тем же email меняет пароль.

6. **Автодеплой** при пуше в `main` — включён по умолчанию.

### Ограничения Render, которые стоит знать заранее

Проверить по своему тарифу, прежде чем закладываться:

- **Persistent Disk доступен только на платных инстансах.** На бесплатном его нет, и диск нельзя примонтировать. Кроме того, сервис с диском не масштабируется больше чем на один инстанс, а деплой перестаёт быть zero-downtime — при обновлении будет короткий простой.
- **Бесплатный Postgres на Render живёт ограниченное время** и затем удаляется. Для боевого сайта нужен платный инстанс.
- **Бесплатный веб-сервис засыпает** при отсутствии трафика, и первый запрос после простоя занимает секунды. Для сайта, который живёт с локального поиска, это заметно бьёт по конверсии.

**Если платный тариф пока не вариант**, самая близкая замена — хранить файлы в S3-совместимом хранилище вместо диска: Cloudflare R2 (бесплатный лимит щедрый) или любой S3. Код к этому готов: весь ввод-вывод файлов заперт в `src/lib/storage.ts` за двумя методами (`put`, `read`). Нужно дописать туда `r2Driver` и поменять одну строку выбора драйвера — бизнес-логика, формы и админка не меняются вообще.

---

## Docker

Продакшен-образ плюс Postgres одной командой. Docker не заменяет запуск через `npm run db:local` и деплой выше — это дополнительный способ.

```bash
cp .env.docker.example .env.docker   # задать AUTH_SECRET: openssl rand -base64 32
docker compose up --build
```

Сайт — http://localhost:3000, проверка — http://localhost:3000/api/health.

### Создать администратора и стартовые данные

Разовые задачи выполняет сервис `tools`: образ со всеми зависимостями и исходниками. В обычный `up` он не входит и в продакшен не выкатывается.

```bash
docker compose run --rm tools npm run db:seed
```

Пароль передаётся через переменную окружения, а не аргументом, чтобы не попасть в историю shell и список процессов:

```bash
read -r ADMIN_EMAIL && read -rs ADMIN_PASSWORD && export ADMIN_EMAIL ADMIN_PASSWORD
docker compose run --rm -e ADMIN_EMAIL -e ADMIN_PASSWORD tools npm run admin:create
```

### Как устроен образ

Multi-stage `Dockerfile` на `node:24-alpine`:

| Стадия | Что делает |
|---|---|
| `deps` | `npm ci` по lock-файлу. Слой сбрасывается только при смене зависимостей |
| `builder` | `prisma generate` и `next build` → `.next/standalone` |
| `migrator` | Prisma CLI для миграций, свой lock в `docker/migrate/`. Версия обязана совпадать с приложением, иначе сборка падает |
| `tools` | `builder` с исходниками для разовых задач |
| `runner` | финальный образ: standalone-сервер, static, public, мигратор |

- Процесс запускается от `node` (uid 1000) под `tini`, слушает `0.0.0.0:3000`.
- Prisma 7 работает через driver adapter без Rust-движка, поэтому Alpine не конфликтует с Prisma.
- `NEXT_PUBLIC_*` вшиваются при сборке (`--build-arg NEXT_PUBLIC_SITE_URL=...`), всё остальное задаётся в рантайме.
- `HEALTHCHECK` опрашивает `/api/health`: 200, если база отвечает на `SELECT 1` за 2 секунды, иначе 503.

### Переменные

| Переменная | Где задаётся | Зачем |
|---|---|---|
| `DATABASE_URL`, `AUTH_SECRET` | рантайм, обязательно | база и подпись сессий |
| `RESEND_API_KEY`, `TURNSTILE_SECRET_KEY`, `NOTIFY_EMAIL`, `MAIL_FROM` | рантайм, по желанию | письма и капча |
| `RUN_MIGRATIONS` | рантайм, по умолчанию `true` | `false` — миграции запускает кто-то другой |
| `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | build arg | вшиваются в клиентский код |
| `APP_VERSION`, `GIT_COMMIT` | build arg | видны в `/api/health` |

### Миграции

При каждом старте контейнер выполняет `prisma migrate deploy`, а потом запускает сервер. Команда идемпотентна: применяет только новые миграции. Если миграция упала, контейнер завершается и не начинает отдавать трафик со схемой, которая не совпадает с кодом.

Для одной реплики это самый простой надёжный вариант. При нескольких репликах правильнее отдельный шаг деплоя: job, который один раз прогоняет миграции, а у приложения `RUN_MIGRATIONS=false`. Иначе реплики стартуют одновременно и конкурируют за миграции (Prisma держит advisory lock, но время старта всё равно растёт).

### Тома

| Том | Путь в контейнере | Что хранит |
|---|---|---|
| `pgdata` | `/var/lib/postgresql/data` | данные Postgres |
| `uploads` | `/app/uploads` | фото из заявок, отзывов и портфолио |

`docker compose down` тома сохраняет, `docker compose down -v` удаляет вместе с данными.

### Размер

≈ 125 МБ сжатого образа (столько скачивает `docker pull`), ≈ 550 МБ в распакованном виде: Node 24 ~180 МБ, приложение ~55 МБ, Prisma CLI для миграций ~190 МБ. Чтобы заметно уменьшить образ, мигратор выносят в отдельный образ для job-а миграций: рантайм тогда весит около 240 МБ.

---

## CI/CD

Два workflow в `.github/workflows/`, запуск на push и pull request в `master`.

```mermaid
flowchart LR
    subgraph ci["ci.yml — проверки кода"]
        direction TB
        lint[lint]
        tc[typecheck]
        test[test]
        build[next build]
        hado[hadolint]
    end

    subgraph img["docker.yml — образ"]
        direction TB
        b[docker build<br/>кэш type=gha] --> smoke[smoke-тест<br/>app + postgres:16<br/>/api/health]
        smoke --> trivy[Trivy<br/>SARIF + гейт CRITICAL]
        trivy --> push{master<br/>или тег v*?}
        push -- да --> ghcr[(ghcr.io<br/>amd64 + arm64<br/>sha-, latest, semver)]
        push -- PR --> stop[без push]
    end

    commit([push / PR]) --> ci
    commit --> img
```

- **ci.yml** — линтер, типы, тесты (`node:test` через `tsx`), сборка Next и hadolint. Job-ы идут параллельно, каждый ставит зависимости из npm-кэша.
- **docker.yml** — образ собирается, поднимается рядом с Postgres на чистой базе, сканируется Trivy и только после этого публикуется в GHCR для `linux/amd64` и `linux/arm64` (arm64 — под эмуляцией QEMU, только при публикации). Теги: `sha-<коммит>` всегда, `latest` для `master`, `1.2.3` и `1.2` для тега `v1.2.3`.
- Публичные значения, которые вшиваются в сборку (`NEXT_PUBLIC_SITE_URL`, ключ сайта Turnstile), берутся из переменных репозитория `SITE_URL` и `TURNSTILE_SITE_KEY`.
- Сторонние actions закреплены по SHA коммита, токен получает минимальные права, Dependabot раз в неделю обновляет npm, actions и Docker-образы.

---

## Продакшен

makefixit.cz работает на собственном VPS (Oracle Cloud, Ampere A1 / arm64) в Docker Compose: Caddy с автоматическим HTTPS → приложение → PostgreSQL 16, образ скачивается из GHCR по тегу `sha-<коммит>`, ночные бэкапы базы и загрузок. Настройка сервера, обновление, откат и восстановление — в [deploy/README.md](deploy/README.md).

---

## Что где лежит

```
prisma/schema.prisma        модели: Service, Review, Lead, AdminUser, RateLimit, ContentBlock
prisma/seed.ts              стартовый прайс (14 услуг) и текстовые блоки
scripts/create-admin.ts     создание/смена пароля администратора
messages/{ru,cs,en}.json    ВЕСЬ интерфейсный текст
src/i18n/                   маршрутизация локалей next-intl
src/proxy.ts                бывший middleware — в Next 16 он называется так
src/lib/
  prisma.ts                 клиент БД (driver adapter, без Rust-движка)
  storage.ts                файлы: единственное место, знающее про диск
  mail.ts                   письма через Resend
  antispam.ts               honeypot, Turnstile, rate limit, эвристики
  validation.ts             схемы Zod
src/app/[locale]/           публичные страницы
src/app/admin/              закрытая часть
src/app/actions.ts          серверные экшены форм
src/app/api/health/         healthcheck для Docker и CI
Dockerfile                  образ (multi-stage), docker/ — entrypoint и CLI миграций
docker-compose.yml          локальный запуск образа с Postgres
deploy/                     продакшен: compose с Caddy, бэкапы, работа с базой по SSH
.github/                    CI, сборка образа, Dependabot
```

### Правки контента

- Тексты интерфейса — `messages/*.json`.
- Услуги и цены — админка `/admin/services`, изменения видны на сайте сразу.
- Блоки «о мастере» и шаги работы — таблица `ContentBlock`; если записи нет, берётся текст из словаря.

---

## Как устроена защита от спама

Пять слоёв, каждый работает независимо:

1. **Honeypot** — скрытое поле `company_website`. Заполнено — запрос тихо отбрасывается, боту возвращается «успех», чтобы он не подбирал обход.
2. **Turnstile** — серверная проверка токена. Пока ключи не заданы, слой отключён.
3. **Rate limit** — не больше 3 отправок с одного IP за 10 минут, счётчик в таблице `RateLimit`.
4. **Эвристики** — два и более ссылок в тексте или сплошной капс ставят отзыву флаг `flagged`. Это пометка для модератора, а не блокировка: ложное срабатывание не должно стоить настоящему клиенту отзыва.
5. **Ручная модерация** — главный барьер. Отзыв создаётся со статусом `PENDING` и на сайте не виден, пока его не одобрят в `/admin/reviews`.

---

## Полезные команды

```bash
npm run dev            # разработка
npm run build          # прод-сборка (prisma generate + next build)
npm run lint           # ESLint
npm run typecheck      # tsc --noEmit
npm test               # smoke-тесты (node:test)
npm run db:migrate     # новая миграция из изменений схемы
npm run db:deploy      # применить миграции (прод)
npm run db:seed        # стартовые данные, идемпотентно
npm run db:studio      # визуальный просмотр БД
npm run admin:create   # создать админа или сменить пароль
```
