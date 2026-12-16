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
apps/server           Fastify API, ответ сверяется с контрактом в тесте
apps/web              Vite + React + Mantine, использует SDK через прокси
```

Внешнее поведение описано в `docs/specification.md`, словарь проекта — в `GLOSSARY.md`, принятые решения — в `docs/adr/`.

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
- `apps/server/test/booking-create.test.ts` — `POST /bookings`: `201` с UUID, `404`, `422` для старта вне правил, `409` при пересечении, примыкание и параллельные запросы на один слот.
- `apps/server/test/booking-upcoming.test.ts` — `GET /bookings/upcoming`: только `start >= now`, сортировка по возрастанию старта.
- `apps/web/test/app.test.tsx` — рендерит приложение в jsdom, проверяет тексты главной страницы, переход по кнопке «Записаться» на `/booking`, список видов брони с названием, описанием и длительностью, пустое состояние «Пока нет видов брони» и обратную ссылку на главную.
- `apps/web/test/admin-meeting-types.test.tsx` — открывает `/admin/meeting-types`, заполняет форму и проверяет появление созданного типа в списке, а также ошибки рядом с формой: `409` для занятого `id` и `422` с деталями валидации.
- `apps/web/test/booking-type.test.tsx` — страница `/booking/:typeId`: карточка типа, `404` «Тип встречи не найден» и переход из списка.
- `apps/web/test/booking-slots.test.tsx` — календарь на 14 дней, неактивные дни без стартов, выбор дня и старта.
- `apps/web/test/booking-create.test.tsx` — успешная бронь со сводкой, «Записаться ещё» и обработка конфликта `409` с обновлением слотов.
- `apps/web/test/admin-bookings.test.tsx` — список предстоящих встреч и пустое состояние «Предстоящих встреч нет».
- `apps/web/e2e/booking.spec.ts` — Playwright поднимает настоящие API и веб-приложение: владелец создаёт тип события, гость бронирует слот и видит сводку, владелец видит встречу на `/admin/bookings`. Перед первым запуском установите браузер: `pnpm exec playwright install chromium`. В CI шаг `playwright install --with-deps chromium` выполняется перед `mise run check`, который включает E2E.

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
