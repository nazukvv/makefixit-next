# MakeFixIt — makefixit.cz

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
npm run db:migrate     # новая миграция из изменений схемы
npm run db:deploy      # применить миграции (прод)
npm run db:seed        # стартовые данные, идемпотентно
npm run db:studio      # визуальный просмотр БД
npm run admin:create   # создать админа или сменить пароль
```
