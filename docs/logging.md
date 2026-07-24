# Logging strategy

The service uses **nestjs-pino** with JSON logs in `test`/`production` and pretty-printed single-line logs in `development`.

## What is logged

| Event | Level | Where |
|---|---|---|
| Application start / shutdown | `info` | `main.ts` |
| HTTP request lifecycle | `info` (auto) | `pino-http` |
| vPIC request failures / retries | `warn` | `VpicClient` |
| Per-make ingestion failures | `error` | `IngestionService` |
| Ingestion start / completion | `info` | `IngestionService` |
| Unexpected exceptions | `error` | `GlobalExceptionFilter` |
| Fatal bootstrap failure | `error` (stderr JSON) | `main.ts` |

## Configuration

- `LOG_LEVEL` controls the Pino level (`fatal` … `silent`).
- Authorization headers are redacted via `pinoHttp.redact`.
- Prefer structured fields (`err`, `makeId`, `url`, `attempt`) over string interpolation so logs stay queryable.
