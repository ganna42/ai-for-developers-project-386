# AGENTS.md

## Команды

Все команды запускаются из корня; версии инструментов фиксирует `mise.toml`.

- `mise install` — установить Node.js, pnpm, hk и pitchfork.
- `mise run install` — установить зависимости из lock-файла.
- `mise run dev` — поднять API (`:3000`) и веб (`:5173`) как daemons mise.
- `mise daemons status`, `mise daemons logs`, `mise daemons stop` — состояние dev-серверов.
- `mise run check` — все проверки: генерация, lint, типы, тесты, build.
- `mise run generate` — пересобрать OpenAPI-спеку и клиент.
- `mise run lint`, `mise run typecheck`, `mise run test`, `mise run build` — отдельные проверки.
- `mise run fix` — автоисправления hk.

Прямые аналоги: `pnpm check`, `pnpm generate`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`.

## Устройство

- `packages/api-spec` — TypeSpec-контракт, сейчас `GET /health`.
- `packages/api-client` — SDK и Zod-схемы Hey API; `src/generated` генерируется, вручную не правится.
- `apps/server` — Fastify, реализует контракт; тест проверяет ответ Zod-схемой из клиента.
- `apps/web` — Vite + React + Mantine; `src/api.ts` настраивает SDK на текущий origin, Vite проксирует `/health` на `:3000`.
- `tsp-output/` не коммитится и пересоздаётся через `pnpm generate`.

## Правила

- Коммиты — Conventional Commits: `feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:` и т.д. Формат проверяет hk в `commit-msg`.
- После изменения спеки выполнить `pnpm generate` и закоммитить изменения в `packages/api-client/src/generated`.
- Зависимости ставятся только через pnpm из корня; lock-файл коммитится.
- Новые пакеты добавляются в `apps/*` или `packages/*` и подхватываются workspace-конфигурацией.

## Agent skills

### Issue tracker

Issues и спеки живут в GitHub Issues этого репозитория (`ganna42/ai-for-developers-project-386`), работа через `gh`. See `docs/agents/issue-tracker.md`.

### Triage labels

Пять канонических ролей, строки совпадают с именами: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`; категории — `bug` / `enhancement`. See `docs/agents/triage-labels.md`.

### Domain docs

Один bounded context: `GLOSSARY.md` и `docs/adr/` в корне. See `docs/agents/domain.md`.
