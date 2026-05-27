# Notification Preferences Service

A NestJS + TypeScript + PostgreSQL service that acts as the single source of truth for notification delivery decisions. It answers one core question: *can we send this notification to this user right now?*

---

## Quick Start (Docker)

```bash
# 1. Start postgres
docker compose up -d postgres

# 2. Copy env and install
cp .env.example .env
npm install

# 3. Run (migrations + seed run automatically on startup)
npm run start:dev
```

The server starts on http://localhost:3000.

---

## Manual Setup (without Docker)

1. Create a postgres user and database:
   ```sql
   CREATE USER notif WITH PASSWORD 'notif';
   CREATE DATABASE notification_prefs OWNER notif;
   ```

2. Copy and edit the env file:
   ```bash
   cp .env.example .env
   # edit DB_HOST, DB_USER, DB_PASS, DB_NAME as needed
   ```

3. Install and start:
   ```bash
   npm install
   npm run start:dev
   ```

Migrations and seed data run automatically when the app starts (`migrationsRun: true`).

---

## Running Tests

```bash
# Unit tests (no database required — pure domain logic)
npm test

# E2E tests (requires a running PostgreSQL instance)
npm run test:e2e
```

The unit tests cover the evaluation function and quiet-hours timezone math in isolation.  
The E2E tests spin up the full NestJS app against a real database and verify all five business scenarios.

---

## API Reference

### GET /users/:id/preferences

Returns merged preferences for a user (user overrides + system defaults + quiet hours config).

```bash
curl http://localhost:3000/users/user-1/preferences
```

```json
{
  "userId": "user-1",
  "preferences": [
    { "notificationType": "transactional_email", "channel": "email", "enabled": true, "source": "default" },
    { "notificationType": "marketing_email", "channel": "email", "enabled": false, "source": "default" }
  ],
  "quietHours": null
}
```

### POST /users/:id/preferences

Update channel settings and/or quiet hours. All fields are optional; only provided fields are updated.

```bash
# Disable marketing email + set quiet hours
curl -X POST http://localhost:3000/users/user-1/preferences \
  -H 'Content-Type: application/json' \
  -d '{
    "channels": [
      { "notificationType": "marketing_email", "channel": "email", "enabled": false }
    ],
    "quietHours": { "startTime": "22:00", "endTime": "08:00", "timezone": "Europe/Moscow" }
  }'

# Remove quiet hours
curl -X POST http://localhost:3000/users/user-1/preferences \
  -H 'Content-Type: application/json' \
  -d '{ "quietHours": null }'
```

### POST /evaluate

Check whether a notification can be sent. Returns `allow` or `deny` with a reason.

```bash
curl -X POST http://localhost:3000/evaluate \
  -H 'Content-Type: application/json' \
  -d '{
    "userId": "user-1",
    "notificationType": "marketing_sms",
    "channel": "sms",
    "region": "EU",
    "datetime": "2026-05-21T21:30:00Z"
  }'
```

```json
{ "decision": "deny", "reason": "blocked_by_global_policy" }
```

**Possible deny reasons:**
- `blocked_by_global_policy` — admin policy blocks this type+channel in this region
- `disabled_by_user` — user explicitly turned this off
- `quiet_hours` — current time is within user's DND window (marketing types only)
- `disabled_by_default` — no user preference and system default is off

---

## Architecture

The project is split into three clear layers that never reach upward.

**Domain** (`src/domain/`) holds pure TypeScript — no NestJS, no database. `evaluation.ts` contains a single function that takes a context object and returns a decision. `quiet-hours.ts` does the timezone-aware time math using Luxon. These files are the most important ones and can be unit-tested with zero setup.

**Infrastructure** (`src/database/`) handles all persistence. TypeORM entities map to four tables: `default_preferences` (system defaults, seeded once), `user_preferences` (per-user overrides), `quiet_hours`, and `global_policies`. Every write goes through `upsert` so operations are naturally idempotent.

**Application modules** (`src/preferences/`, `src/evaluation/`) wire it all together as NestJS modules. The preferences module handles the CRUD API. The evaluation module loads all relevant data in parallel, delegates to the domain function, and logs the outcome.

**Evaluation priority order:** global policy → user preference → quiet hours → system default → allow. Quiet hours only block marketing notification types; transactional notifications are always allowed.

---

## What I'd Add for Production

- **Audit log** — append-only table recording every preference change with who changed it and when. Essential for GDPR/compliance and debugging.
- **Caching** — global policies and defaults don't change often; a short Redis TTL on those would cut DB load significantly on high `/evaluate` traffic.
- **OpenTelemetry** — replace pino counters with proper tracing. The `notification.evaluated` log entries are natural span candidates.
- **Rate limiting** — guard `/evaluate` per userId to prevent abuse.
- **GDPR delete endpoint** — `DELETE /users/:id/preferences` to erase all personal data.
- **Admin API** — endpoints to manage global policies (currently seeded via migration).
- **`notificationType` validation against `channel`** — e.g. `marketing_email` with channel `sms` should be rejected; right now the validator doesn't enforce this cross-field constraint.
- **Pagination on GET preferences** — not needed now (6 fixed combos) but would matter if notification types become configurable.
# notification-preferences-service
