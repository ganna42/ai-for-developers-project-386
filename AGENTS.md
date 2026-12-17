# AGENTS.md

## Команды

Все команды запускаются из корня; версии инструментов фиксирует `mise.toml`.

- `mise install` — установить Node.js, pnpm, hk и pitchfork.
- `mise run install` — установить зависимости из lock-файла.
- `mise run dev` — поднять API (`:3000`) и веб (`:5173`) как daemons mise.
- `mise daemons status`, `mise daemons logs`, `mise daemons stop` — состояние dev-серверов.
- `mise run check` — все проверки: генерация, lint, типы, тесты, build и E2E. Перед первым локальным запуском E2E установите браузер: `pnpm exec playwright install chromium`.
- `mise run e2e` — только браузерный E2E-сценарий Playwright с настоящим API (входит в `mise run check`; в CI браузер ставится перед `check`).
- `mise run generate` — пересобрать OpenAPI-спеку и клиент.
- `mise run lint`, `mise run typecheck`, `mise run test`, `mise run build` — отдельные проверки.
- `mise run fix` — автоисправления hk.
- `docker build -t booking-calendar .` и `docker run --rm -p 3000:3000 -e PORT=3000 booking-calendar` — сборка и запуск production-образа; порт берётся из `PORT` (по умолчанию 3000). На macOS CLI Docker может лежать в `/Applications/Docker.app/Contents/Resources/bin`.

Прямые аналоги: `pnpm check`, `pnpm generate`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm e2e`, `pnpm build`.

## Устройство

- `packages/api-spec` — TypeSpec-контракт: health, типы событий, слоты, брони.
- `packages/api-client` — SDK и Zod-схемы Hey API; `src/generated` генерируется, вручную не правится.
- `apps/server` — Fastify, реализует контракт; in-memory хранилище создаётся в `buildApp` (`meetingTypes`, `bookings`), `now` инъектируется для тестов, расчёт слотов — в `src/slots.ts`; в production раздаёт собранный `apps/web/dist` и SPA-fallback (кроме путей `/health`, `/meeting-types`, `/bookings`) с `WEB_ROOT`; тесты проверяют ответы Zod-схемами из клиента.
- `Dockerfile`, `.dockerignore`, `render.yaml` — production-образ (порт из `PORT`, автозапуск) и Blueprint Render (Docker, free plan, health check `/health`); `opencode.json` — проектная конфигурация Render MCP без секретов, ключ берётся из `RENDER_API_KEY`; `.env.example` — шаблон переменных, `.env*` исключены из Git. Публичная ссылка и ограничение про сброс in-memory данных описаны в README.
- `apps/web` — Vite + React + Mantine; маршруты `/`, `/booking`, `/booking/:typeId`, `/admin/meeting-types`, `/admin/bookings`. `src/api.ts` настраивает SDK на текущий origin, Vite проксирует `/health`, `/meeting-types` и `/bookings` на `:3000`. Форматирование даты и времени владельца — `src/format.ts`. UI-тесты (Vitest) лежат в `test/`, E2E (Playwright) — в `e2e/`, конфиг — `apps/web/playwright.config.ts`.
- `tsp-output/` не коммитится и пересоздаётся через `pnpm generate`.

## Правила

- Коммиты — Conventional Commits: `feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:` и т.д. Формат проверяет hk в `commit-msg`.
- Коммиты реализации ссылаются на тикет: в теле коммита указывать `Refs #<номер>` (например, `Refs #20`).
- После изменения спеки выполнить `pnpm generate` и закоммитить изменения в `packages/api-client/src/generated`. В CI после `mise run check` выполняется `git diff --exit-code -- packages/api-client/src/generated`, поэтому устаревшие сгенерированные артефакты роняют сборку.
- Зависимости ставятся только через pnpm из корня; lock-файл коммитится. Это касается и `@playwright/test`.
- Новые пакеты добавляются в `apps/*` или `packages/*` и подхватываются workspace-конфигурацией.
- Рабочие часы и зона владельца — фиксированные константы: Пн–Пт, 09:00–18:00, `Europe/Moscow`. Окно записи — 14 календарных дней, старты на 15-минутной сетке, слот целиком помещается в рабочие часы. Брони занимают `[start, start + durationMinutes)`: пересечения запрещены, примыкание разрешено. Подробности — в `docs/specification.md` и `docs/adr/0001-working-hours-and-derived-slots.md`.
- Тесты не должны зависеть от реального времени и TZ хоста: «сейчас» передаётся в `buildApp` через `now`.
- `apps/server/test` и `apps/web/test` гоняются Vitest; `apps/web/e2e` — только Playwright (Vitest ограничен `test/**`).
- Не удалять `/health` и не трогать `.github/workflows/hexlet-check.yml`; репозиторий не переименовывать.

## Agent skills

### Issue tracker

Issues и спеки живут в GitHub Issues этого репозитория (`ganna42/ai-for-developers-project-386`), работа через `gh`. See `docs/agents/issue-tracker.md`.

### Triage labels

Пять канонических ролей, строки совпадают с именами: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`; категории — `bug` / `enhancement`. See `docs/agents/triage-labels.md`.

### Domain docs

Один bounded context: `GLOSSARY.md` и `docs/adr/` в корне. See `docs/agents/domain.md`.
