# Error handling strategy

## Domain errors

Typed errors live in `src/common/errors/domain.errors.ts`:

| Class | Code | Typical cause |
|---|---|---|
| `NetworkError` | `NETWORK_ERROR` | Timeouts, non-2xx HTTP, exhausted retries |
| `XmlParseError` | `XML_PARSE_ERROR` | Empty or unparseable XML |
| `TransformationError` | `TRANSFORMATION_ERROR` | Missing nodes or invalid field values |
| `PersistenceError` | `PERSISTENCE_ERROR` | Database write/query failures |

## Handling rules

- **External API** — `VpicClient` retries transient failures with exponential backoff, then throws `NetworkError`.
- **XML / transform** — failures fail the current make only; the ingestion worker logs and continues.
- **Database** — repository methods wrap TypeORM errors as `PersistenceError`.
- **HTTP / GraphQL** — `GlobalExceptionFilter` maps domain codes to HTTP status codes and structured GraphQL error extensions.
- **Process** — Nest shutdown hooks plus `SIGINT`/`SIGTERM` handlers close the app gracefully. Fatal bootstrap errors are logged as JSON to stderr before `process.exit(1)`.

## Status mapping

- `NETWORK_ERROR` → 502
- `XML_PARSE_ERROR` / `TRANSFORMATION_ERROR` → 422
- `PERSISTENCE_ERROR` → 503
- Unknown → 500
