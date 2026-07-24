# Configuration approach

Configuration is loaded once at process start from environment variables, validated with **Zod**, and exposed through a Nest global `AppConfigService`.

## Flow

1. `loadConfig(process.env)` parses and coerces values (`src/config/config.schema.ts`).
2. Invalid values throw immediately with a joined issue list (fail fast).
3. Environment-aware defaults are applied:
   - `DATABASE_SYNCHRONIZE` defaults to `true` outside production.
   - `INGEST_MAKES_LIMIT` defaults to `25` outside production; unlimited in production when unset.
4. `AppConfigService` provides typed accessors (`database`, `vpic`, `ingest`, …).

## Multi-environment support

| Environment | Typical behavior |
|---|---|
| `development` | Pretty logs, schema sync on, limited ingestion |
| `test` | Silent logs, startup ingestion disabled by e2e setup |
| `production` | JSON logs, schema sync off unless overridden, full ingest unless limited |

Copy `.env.example` to `.env` for local runs. Docker Compose injects environment variables directly into the `app` service.
