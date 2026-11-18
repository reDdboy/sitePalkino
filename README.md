# Сайт храма Преподобного Серафима Саровского (село Палкино)

Сайт на Next.js и Express API с админ-панелью лежат в одном репозитории. Для локальной разработки сайт и API запускаются через `npm run dev`, а MySQL работает в Docker. Пересобирать Docker-образы при обычной разработке не нужно.

```
sitepalkino/
├── app/                     # сайт на Next.js
│   ├── lib/api.ts           # клиент публичного API
│   ├── components/          # карточки новостей и расписания
│   ├── news/                # страница новостей
│   └── schedule/            # список и календарь богослужений
├── server/                  # API + админка
│   ├── src/                 # Express-сервер
│   │   └── data/            # демонстрационные данные для первого запуска
│   ├── admin-panel/         # React-админка (собирается в dist/)
│   ├── uploads/             # загруженные картинки
│   └── .env                 # локальные настройки API (не коммитится)
├── scripts/
│   ├── dev.mjs              # MySQL + API + сайт
│   ├── db.mjs               # команды db:up / db:down / db:logs
│   └── db-compose.mjs       # общий запуск docker-compose.db.yml
├── docker-compose.db.yml    # только MySQL для локальной разработки
├── docker-compose.yml       # альтернатива: весь проект в Docker
├── docker-compose.mysql.yml # MySQL для полного Docker-запуска
├── Dockerfile               # образ сайта
├── server/Dockerfile        # образ API + админки
├── .env.example             # адреса API для сайта
├── .env.docker.example      # пароли для MySQL/Docker
└── package.json
```

## Быстрый старт

Нужны Node.js 20+, npm и запущенный Docker Desktop.

```bash
# 1. Зависимости сайта и API
npm install
npm run setup:server

# 2. Пароли Docker/MySQL
cp .env.docker.example .env.docker

# 3. Настройки API
cp server/.env.example server/.env
#    Откройте server/.env и задайте:
#    ADMIN_PASSWORD=<пароль входа в админку>
#    SESSION_SECRET=<любая длинная строка>
#    DB_PASSWORD должен совпадать с MYSQL_PASSWORD из .env.docker

# 4. Адрес API для сайта
cp .env.example .env.local

# 5. Запуск
npm run dev
```

`npm run dev` сам:
1. поднимает MySQL в Docker на порту **3307**;
2. ждёт готовности базы;
3. выполняет `db:init` — создаёт таблицы и начальные данные;
4. запускает API на 3001 и сайт на 3000.

После запуска:

| Что | Адрес |
|---|---|
| Сайт | http://localhost:3000 |
| API | http://localhost:3001/api/health |
| Админка | http://localhost:3001/admin |
| MySQL | localhost:3307 |

`Ctrl+C` останавливает только сайт и API. MySQL продолжает работать в Docker — данные сохраняются. Остановить базу:

```bash
npm run db:down
```

Если админка открывается с ошибкой 503, её нужно собрать:

```bash
npm run setup:admin
```

## Как это работает

```
npm run dev
   ├── docker compose -f docker-compose.db.yml up -d   → MySQL :3307
   ├── npm --prefix server run db:init                 → таблицы + seed
   ├── vite build --watch (admin-panel)                → пересборка админки
   ├── node --watch server/src/server.js               → API :3001
   └── next dev                                        → сайт :3000
```

- Сайт в режиме разработки читает API по `http://127.0.0.1:3001` (серверный рендер) и `http://localhost:3001` (картинки/браузер).
- API подключается к MySQL на `127.0.0.1:3307` с данными из `server/.env`.
- Docker используется только для базы. Код API и сайта меняется сразу, без пересборки образов.
- Админка отдаётся API из `server/admin-panel/dist`. При `npm run dev` запускается `vite build --watch`, поэтому изменения в `server/admin-panel/src` автоматически пересобираются, и `/admin` после обновления страницы показывает новую версию. Пересобирать Docker не нужно.
- Для полноценного HMR админки можно отдельно запустить `npm run dev:admin` — Vite на 5173.

### Как менять сайт

- **Новости, расписание и страница «Деятельность»** — через админку. Сохранённые данные лежат в MySQL и сразу видны на сайте после обновления страницы.
- **Код и вёрстка сайта** (`app/`, `app/styles/globals.css`) — меняются в редакторе, `next dev` подхватывает изменения без перезапуска.
- **Код API** (`server/src/`) — `node --watch` перезапускает сервер сам.
- **Админка** — изменения в `server/admin-panel/src` автоматически пересобираются в `dist` при `npm run dev`. Достаточно обновить страницу `/admin`. Для HMR можно запустить `npm run dev:admin` (Vite на 5173).

`next.config.js` включает `output: 'export'` только для production-сборки. В dev-режиме сайт работает как обычный Next-сервер и перерисовывает страницы при каждом запросе.

Если изменения не видны:

1. Проверьте, что сайт открыт на `http://localhost:3000`, а не на старом Docker-контейнере.
2. Обновите страницу с очисткой кеша (`Cmd+Shift+R`).
3. Посмотрите терминал `npm run dev` на ошибки.
4. Удалите кеш Next и запустите снова:

```bash
rm -rf .next
npm run dev
```

### Если MySQL не нужна

Для быстрого прототипа можно отключить базу в `server/.env`:

```bash
DB_ENABLED=false
```

Тогда API будет хранить данные в памяти, и они пропадут после перезапуска. Docker при этом не запускается.

## MySQL в Docker

```bash
npm run db:up      # поднять MySQL
npm run db:logs    # смотреть логи MySQL
npm run db:down    # остановить контейнер (данные сохраняются)
npm run db:init    # создать/обновить таблицы и seed-данные
```

Параметры по умолчанию:

| Параметр | Значение |
|---|---|
| Порт на хосте | `3307` |
| База | `palkino` |
| Пользователь | `palkino` |
| Пароль | `MYSQL_PASSWORD` из `.env.docker` (по умолчанию `palkino`) |
| Volume | `sitepalkino_mysql_data` |

Порт 3307 выбран специально, чтобы не конфликтовать с MySQL, установленной на Mac. Если меняете `MYSQL_PASSWORD` в `.env.docker`, поменяйте `DB_PASSWORD` в `server/.env`.

Полностью удалить данные MySQL (осторожно, новости и расписание будут потеряны):

```bash
docker compose -f docker-compose.db.yml down -v
```

## Полный запуск в Docker (альтернатива)

Если нужно проверить весь проект в контейнерах, сайт и API можно запустить вместе с MySQL. Этот режим не используется при обычной разработке.

```bash
docker compose --env-file .env.docker \
  -f docker-compose.yml -f docker-compose.mysql.yml up --build
```

Перед этим остановите локальные процессы и MySQL из `docker-compose.db.yml`, чтобы не занимать порты 3000/3001/3307:

```bash
npm run db:down
```

В этом режиме сайт и API общаются внутри Docker-сети, а данные MySQL лежат в том же volume `sitepalkino_mysql_data`.

## Инструкция для программиста

### Команды

| Команда | Что делает |
|---|---|
| `npm run dev` | MySQL в Docker + API + сайт + авто-сборка админки |
| `npm run dev:web` | Только сайт (`next dev`) |
| `npm run dev:server` | Только API (`node --watch`) |
| `npm run dev:admin` | Админка в режиме HMR на 5173 |
| `npm run db:up` | Поднять только MySQL в Docker |
| `npm run db:down` | Остановить MySQL |
| `npm run db:logs` | Логи MySQL |
| `npm run db:init` | Создать таблицы и seed-данные |
| `npm run build` | Статическая сборка сайта в `out/` |
| `npm run build:admin` | Пересборка админки |
| `npm run setup:server` | `npm install` для API |
| `npm run setup:admin` | Установка зависимостей и сборка админки |
| `npm --prefix server test` | Тесты API (17 тестов) |

Проверка типов сайта:

```bash
npx tsc --noEmit
```

### Переменные окружения

`server/.env`:

| Переменная | Назначение |
|---|---|
| `PORT` | Порт API, по умолчанию 3001 |
| `ADMIN_PASSWORD` | Пароль входа в админку |
| `SESSION_SECRET` | Секрет сессий |
| `CORS_ORIGIN` | Адреса для админских запросов с cookie |
| `DB_ENABLED` | `true` — MySQL, `false` — память |
| `DB_HOST` / `DB_PORT` | Для Docker: `127.0.0.1` / `3307` |
| `DB_USER` / `DB_PASSWORD` / `DB_NAME` | Доступ к MySQL |
| `DB_SKIP_CREATE` | `true`, если базу создаёт контейнер MySQL |
| `APP_TIMEZONE` | Часовой пояс расписания |

`.env.local`:

```bash
NEXT_PUBLIC_API_URL=http://localhost:3001
API_URL=http://127.0.0.1:3001
```

### Где менять данные

- **Новости, расписание и «Деятельность»** — через админку: они сохраняются в MySQL и сразу появляются на сайте.
- **Демонстрационные данные первого запуска** — `server/src/data/news.js`, `server/src/data/schedule.js`, `server/src/data/pages.js`, `server/src/data/temple.js`.
- **Статические тексты** («О храме», «История», «Таинства», реквизиты) пока лежат в компонентах сайта.

### API

Публичные методы:

| Метод | Адрес | Описание |
|---|---|---|
| GET | `/api/health` | Состояние API и базы |
| GET | `/api/info` | Данные о храме |
| GET | `/api/news?limit=` | Новости, свежие первыми |
| GET | `/api/news/:id` | Одна новость |
| GET | `/api/schedule?upcoming=false&limit=100` | Расписание |
| GET | `/api/schedule/upcoming` | Ближайшие богослужения |
| GET | `/api/pages/:slug` | Текст редактируемой страницы, например `/api/pages/activities` |

Админские методы требуют cookie-сессию и доступны по `/api/admin/*`. Вход — `POST /api/admin/login` с `{ "password": "..." }`. Страница «Деятельность» сохраняется через `PUT /api/admin/pages/activities`.

### Ограничения текущего этапа

- В dev-режиме сайт работает динамически. При `npm run build` включается статический экспорт (`output: 'export'`): данные забираются из API один раз и «замораживаются» в `out/`. Для публикации понадобится пересборка после изменений или переход на SSR.
- При статической сборке API должен быть запущен, иначе новости и расписание попадут в `out/` пустыми.
- В `server/src/data/schedule.js` есть демонстрационная запись на 8 ноября 2026 года. Замените её реальным расписанием.
- Сессии админки хранятся в памяти API: после перезапуска API нужно войти заново.

## Инструкция для пользователя (редактора сайта)

1. Убедитесь, что Docker Desktop запущен.
2. Программист или администратор компьютера запускает `npm run dev` — сайт, API и база поднимаются автоматически.
3. Откройте админку: **http://localhost:3001/admin**.
4. Введите пароль из `server/.env` (`ADMIN_PASSWORD`).
5. Выберите вкладку:
   - **Новости** — «+ Добавить новость», заполните заголовок, дату, описание и текст, при необходимости загрузите фотографии. Сохраните.
   - **Расписание** — выберите день, добавьте время и название богослужения. Сохраните.
   - **Деятельность** — измените заголовок, текст и при необходимости картинку страницы. Сохраните.
6. Откройте сайт **http://localhost:3000** и обновите страницу — изменения уже видны.
7. Данные хранятся в MySQL в Docker и не пропадают после `Ctrl+C` или перезагрузки. Полностью удаляются только командой `down -v`.

Важно:

- В демонстрационном расписании есть запись «Демонстрационная запись для локальной разработки» — её нужно заменить настоящей.
- Локальный пароль нельзя использовать на реальном сервере.
- Для публикации сайта в интернете нужен сервер, домен и отдельная production-настройка.

## Частые проблемы

**`npm run dev` пишет, что Docker не найден.** Запустите Docker Desktop. Если Docker не нужен, поставьте `DB_ENABLED=false` в `server/.env`.

**Порт 3307 занят.** Скорее всего, уже запущена другая MySQL. Остановите её или измените порт в `docker-compose.db.yml` и `DB_PORT` в `server/.env`.

**MySQL не стала healthy.** Посмотрите `npm run db:logs`. Часто помогает `npm run db:down` и снова `npm run dev`.

**Ошибка доступа к базе.** `DB_PASSWORD` в `server/.env` должен совпадать с `MYSQL_PASSWORD` в `.env.docker` (по умолчанию `palkino`).

**Админка возвращает 503.** Не собрана админка: `npm run setup:admin`.

**После `npm run build` dev-сервер падает или зависает с ошибкой Client Manifest.** Это конфликт кеша production-сборки и dev-режима:

```bash
rm -rf .next
npm run dev
```

**Новости и расписание пустые.** Проверьте `http://localhost:3001/api/health` — там должно быть `"database":"mysql"` и `"databaseOk":true`.

**Изменения в коде не появляются на сайте.** Убедитесь, что не запущен старый полный Docker-стек на 3000/3001 (`docker compose ... ps`), очистите `.next` и перезапустите `npm run dev`.

**Изменения в админке не появляются.** При `npm run dev` в терминале должна быть строка `Запускаю автоматическую сборку админки (watch)`. После сохранения файла дождитесь сообщения Vite о сборке и обновите `/admin` (`Cmd+Shift+R`). Docker при этом пересобирать не нужно.
