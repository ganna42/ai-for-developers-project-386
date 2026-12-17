# Календарь звонков


[![hexlet-check](https://github.com/ganna42/ai-for-developers-project-386/actions/workflows/hexlet-check/badge.svg)](https://github.com/ganna42/ai-for-developers-project-386/actions)

Разработайте совместно с ИИ сервис для бронирования календаря

Учебный проект Хекслета: https://ru.hexlet.io/programs/ai-for-developers
Как это должно работать: https://files.hexlet.app/a/2ipc5m

## Стек

| Слой | Технологии |
|---|---|
| Контракт API | TypeSpec → OpenAPI 3 (`packages/api-spec`) |
| Клиент и схемы | Hey API: TypeScript SDK + Zod (`packages/api-client`) |
| Бэкенд | Fastify 5 + TypeScript (`apps/server`) |
| Фронтенд | Vite 8 + React 19 + Mantine 9 (`apps/web`) |
| Тесты | Vitest |
| Линтер | Oxlint |
| Окружение и задачи | mise (Node, pnpm, hk, pitchfork) |
| Git-хуки | hk |

## Установка

```bash
git clone https://github.com/ganna42/ai-for-developers-project-386.git
cd ai-for-developers-project-386
mise install        # Node.js, pnpm, hk и pitchfork нужных версий
mise run install    # pnpm install --frozen-lockfile
mise run generate   # собрать OpenAPI-спеку и сгенерировать клиент
```

## Запуск

```bash
mise run dev        # поднимает API и веб-приложение как daemons mise
```

- Веб-приложение: http://localhost:5173
- API: http://localhost:3000, проверка — `curl http://localhost:3000/health`

Управление dev-серверами:

```bash
mise daemons status
mise daemons logs
mise daemons stop
```

## Команды

| Команда | Что делает |
|---|---|
| `mise run check` | Все проверки: генерация → lint → типы → тесты → build → E2E |
| `mise run test` | Vitest в `apps/server` и `apps/web` |
| `mise run e2e` | Только браузерный E2E-сценарий Playwright с настоящим API |
| `mise run lint` | Oxlint по репозиторию |
| `mise run typecheck` | `tsc --noEmit` во всех пакетах |
| `mise run build` | Production-сборка веб-приложения |
| `mise run generate` | TypeSpec → OpenAPI → клиент и Zod-схемы |
| `mise run fix` | Автоисправления hk |
| `mise run hooks` | Переустановить Git-хуки |

Те же действия доступны напрямую через `pnpm check`, `pnpm test`, `pnpm e2e`, `pnpm lint`, `pnpm typecheck`, `pnpm build`, `pnpm generate`.

## Структура

```
packages/api-spec     TypeSpec-контракт API: health, типы событий, слоты, брони
packages/api-client   Сгенерированные SDK и Zod-схемы (src/generated не редактируется вручную)
apps/server           Fastify API и раздача собранного SPA, ответы сверяются с контрактом в тестах
apps/web              Vite + React + Mantine, использует SDK через прокси
Dockerfile            Многоступенчатая сборка образа приложения
render.yaml           Blueprint сервиса Render (Docker, free plan)
opencode.json         Проектная конфигурация MCP Render (без секретов)
```

Внешнее поведение описано в `docs/specification.md`, словарь проекта — в `GLOSSARY.md`, принятые решения — в `docs/adr/`.

## Запуск в Docker

```bash
docker build -t booking-calendar .
docker run --rm -p 3000:3000 -e PORT=3000 booking-calendar
```

Порт задаётся переменной окружения `PORT` (по умолчанию 3000). В контейнере Fastify отдаёт и API (`/health`, `/meeting-types`, `/bookings`), и собранный SPA (`/`, `/booking`, `/admin/...`) на одном порту — внешние сервисы, база данных и прокси не нужны. Для проверки другого порта:

```bash
docker run --rm -p 8080:8080 -e PORT=8080 booking-calendar
curl http://localhost:8080/health
```

## Деплой на Render

Публичная ссылка: **https://booking-calendar-s1yy.onrender.com** (проверка здоровья: https://booking-calendar-s1yy.onrender.com/health).

Сервис описан в `render.yaml`: Docker-образ из `Dockerfile`, бесплатный план, health check `/health`, автодеплой из `main`. Render сам передаёт `PORT`, а контейнер автоматически запускает сервер через `CMD`.

**Ограничение хранения данных.** Данные (типы событий и брони) хранятся в памяти процесса и **сбрасываются при перезапуске или редеплое контейнера**. На бесплатном плане Render сервис засыпает после 15 минут без запросов; первый запрос после паузы отвечает дольше обычного (холодный старт), а после него данные также пустые. Базы данных и постоянного хранилища нет.

### Подключение Render MCP без секретов

В проекте лежит `opencode.json` с remote MCP Render; ключ в него не записывается:

```json
{
  "mcp": {
    "servers": {
      "render": {
        "type": "remote",
        "url": "https://mcp.render.com/mcp",
        "oauth": false,
        "headers": {
          "Authorization": "Bearer {env:RENDER_API_KEY}"
        }
      }
    }
  }
}
```

Порядок подключения:

1. Создайте API-ключ в Render Dashboard → Account Settings → API Keys.
2. Добавьте его в окружение своей оболочки (не в файлы репозитория), например в `~/.zshrc`:
   ```bash
   export RENDER_API_KEY='rnd_...'
   ```
   Для локального запуска можно скопировать `.env.example` в `.env`, но `.env` исключён из Git.
3. Перезапустите OpenCode, чтобы процесс увидел переменную окружения.
4. Проверьте подключение:
   ```bash
   opencode mcp list   # render — connected
   ```
5. Выберите workspace Render в сессии агента и попросите выкатить сервис (или запустите деплой из `render.yaml` в Render Dashboard). При пуше в `main` Render пересобирает и перезапускает сервис автоматически.

OAuth-вход `opencode mcp auth render` для OpenCode сейчас недоступен: Render не поддерживает динамическую регистрацию OAuth-клиентов. Токены и ключи в репозиторий не коммитятся; `.env`, `.env.*` (кроме `.env.example`) и локальные конфиги исключены в `.gitignore`.

## Git-хуки и коммиты

Git-хуки настраивает [hk](https://hk.jdx.dev/), версия зафиксирована в `mise.toml`:

- `pre-commit` — линтер;
- `commit-msg` — проверка Conventional Commits;
- `pre-push` — полный `pnpm check`.

Коммиты пишутся в формате Conventional Commits: `feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:` и т.д. Коммиты реализации ссылаются на тикет: `Refs #<номер>` в теле коммита.

## Релизы

Релизный процесс автоматизирован через [release-please](https://github.com/googleapis/release-please). При пуше в `main` workflow `.github/workflows/release-please.yml` разбирает Conventional Commits и создаёт или обновляет release-PR с новой версией в `package.json` и `CHANGELOG.md`. Мерж release-PR создаёт тег и GitHub Release. Настройки лежат в `release-please-config.json` и `.release-please-manifest.json`.

## Тесты

- `apps/server/test/health.test.ts` — поднимает реальный сервер, запрашивает `GET /health` и валидирует ответ Zod-схемой из сгенерированного клиента.
- `apps/server/test/meeting-types.test.ts` — поднимает реальный сервер и проверяет, что `GET /meeting-types` отдаёт типы в порядке создания, включая пустой список; ответ валидируется `zMeetingTypesListResponse`.
- `apps/server/test/create-meeting-type.test.ts` — проверяет `POST /meeting-types`: `201` с созданным типом и его появление в списке, `409` `meeting_type_id_taken` для занятого `id`, `422` `validation_failed` с `details` для невалидного slug, пустых названия и описания и длительности вне 1–480; ответы валидируются Zod-схемами из клиента.
- `apps/server/test/meeting-type-read.test.ts` — `GET /meeting-types/{id}`: `200` и `404` `meeting_type_not_found`.
- `apps/server/test/meeting-type-slots.test.ts` — `GET /meeting-types/{id}/slots` с фиксированным «сейчас»: окно 14 дней, выходные, сетка 15 минут, слот целиком в рабочих часах, исключение занятых интервалов и примыкание, `404`.
- `apps/server/test/booking-create.test.ts` — `POST /bookings`: `201` с UUID, `404`, `422` для старта вне правил, `409` при пересечении (включая частичное наложение встреч разной длительности), примыкание и параллельные запросы на один слот.
- `apps/server/test/booking-upcoming.test.ts` — `GET /bookings/upcoming`: только `start >= now`, сортировка по возрастанию старта.
- `apps/server/test/web.test.ts` — раздача собранного SPA на `/` и клиентских маршрутах, сохранение JSON-ответов API и `404` для отсутствующих статических файлов.
- `apps/web/test/app.test.tsx` — рендерит приложение в jsdom, проверяет тексты главной страницы, переход по кнопке «Записаться» на `/booking`, список видов брони с названием, описанием и длительностью, пустое состояние «Пока нет видов брони» и обратную ссылку на главную.
- `apps/web/test/admin-meeting-types.test.tsx` — открывает `/admin/meeting-types`, заполняет форму и проверяет появление созданного типа в списке, а также ошибки рядом с формой: `409` для занятого `id` и `422` с деталями валидации.
- `apps/web/test/booking-type.test.tsx` — страница `/booking/:typeId`: карточка типа, `404` «Тип встречи не найден» и переход из списка.
- `apps/web/test/booking-slots.test.tsx` — календарь на 14 дней, неактивные дни без стартов, выбор дня и старта.
- `apps/web/test/booking-create.test.tsx` — успешная бронь со сводкой, «Записаться ещё» и обработка конфликта `409` с обновлением слотов.
- `apps/web/test/admin-bookings.test.tsx` — список предстоящих встреч и пустое состояние «Предстоящих встреч нет».
- `apps/web/e2e/booking.spec.ts` — Playwright поднимает настоящие API и веб-приложение: владелец создаёт тип события, гость бронирует слот и видит сводку, владелец видит встречу на `/admin/bookings`. Перед первым запуском установите браузер: `pnpm exec playwright install chromium`. В CI шаг `playwright install --with-deps chromium` выполняется перед `mise run check`, который включает E2E.

В CI после `mise run check` выполняется отдельная проверка `git diff --exit-code -- packages/api-client/src/generated`: если закоммиченные сгенерированные артефакты расходятся с результатом `pnpm generate`, сборка падает.

## Использование

Веб-приложение. Проект для бронирования слотов в календаре.
Владелец календаря всегда один. Он указывает доступные даты и время для звонков. Владелец календаря может просматривать список забронированных слотов. Владелец может создавать типы встреч с разной продолжительностью.
Гость пользуется календарем без регистрации. Гость может бронировать слоты в доступное время в ближайшие 14 дней.
Гость может выбрать дату и время, а также тип встречи. После выбора слот бронируется и становится недоступным для других пользователей.
Данные хранятся в памяти процесса.

---

<details>
<summary>Автоматические тесты Хекслета</summary>

Тесты запускаются на каждый коммит. За запуск отвечает файл `.github/workflows/hexlet-check.yml` — не удаляйте и не переименовывайте ни его, ни репозиторий.

</details>

## О Хекслете

[Хекслет](https://ru.hexlet.io/) — школа программирования: авторские программы обучения с практикой, поддержкой наставников и реальными проектами, которые остаются в резюме. Этот репозиторий — один из таких проектов.
