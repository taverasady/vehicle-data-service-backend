# Vehicle Data Service

NestJS backend that ingests NHTSA vPIC XML vehicle data, transforms it into a unified JSON shape, stores it in PostgreSQL, and exposes it through a single GraphQL endpoint.

## Quick start

### Prerequisites

- Node.js 22+
- Docker / Docker Compose (for PostgreSQL and full-stack runs)

### Local development

```bash
# 1. Install dependencies
npm install

# 2. Copy environment file
cp .env.example .env

# 3. Start PostgreSQL
docker compose up -d postgres

# 4. Run the API (ingests a limited set of makes on startup by default)
npm run start:dev
```

GraphQL Playground / Apollo Sandbox: [http://localhost:3000/graphql](http://localhost:3000/graphql)

### Run everything with Docker

```bash
docker compose up --build
```

This starts PostgreSQL and the API. The app waits for a healthy database, then boots on port `3000`.

## Environment variables

| Variable | Default | Description |
|---|---|---|
| `NODE_ENV` | `development` | `development`, `test`, or `production` |
| `PORT` | `3000` | HTTP port |
| `LOG_LEVEL` | `info` | Pino log level |
| `DATABASE_HOST` | `localhost` | Postgres host |
| `DATABASE_PORT` | `5432` | Postgres port |
| `DATABASE_USER` | `vehicles` | Postgres user |
| `DATABASE_PASSWORD` | `vehicles` | Postgres password |
| `DATABASE_NAME` | `vehicles` | Postgres database name |
| `DATABASE_SSL` | `false` | Enable SSL for Postgres |
| `DATABASE_SYNCHRONIZE` | `true` outside prod | TypeORM schema sync |
| `VPIC_BASE_URL` | NHTSA vehicles API | Base URL for vPIC XML endpoints |
| `VPIC_REQUEST_TIMEOUT_MS` | `30000` | Per-request timeout |
| `VPIC_MAX_RETRIES` | `3` | Retries after the first attempt |
| `VPIC_RETRY_BASE_DELAY_MS` | `500` | Exponential backoff base delay |
| `INGEST_ON_STARTUP` | `true` | Run ingestion when the app boots |
| `INGEST_FORCE` | `false` | Re-ingest even if data already exists |
| `INGEST_CONCURRENCY` | `10` | Parallel make/type fetch workers |
| `INGEST_MAKES_LIMIT` | `25` in non-prod | Cap makes ingested; unset in prod = all |

Configuration is validated on startup with Zod. See [docs/configuration.md](docs/configuration.md).

## Build

```bash
npm run build
npm run start:prod
```

## Scripts

| Script | Purpose |
|---|---|
| `npm run start:dev` | Watch mode |
| `npm run build` | Compile TypeScript |
| `npm run lint` | ESLint |
| `npm test` | Unit tests |
| `npm run test:cov` | Unit tests with coverage |
| `npm run test:e2e` | Integration tests (requires Postgres) |

## Data model

PostgreSQL tables:

- `makes` — `make_id` (PK), `make_name`
- `vehicle_types` — composite PK (`make_id`, `type_id`), `type_name`, FK to `makes`

Transformed JSON shape (matches the challenge gist):

```json
[
  {
    "makeId": 440,
    "makeName": "ASTON MARTIN",
    "vehicleTypes": [
      { "typeId": 2, "typeName": "Passenger Car" },
      { "typeId": 7, "typeName": "Multipurpose Passenger Vehicle (MPV)" }
    ]
  }
]
```

## GraphQL API

Single endpoint: `POST /graphql`

### Schema overview

```graphql
type Make {
  makeId: Int!
  makeName: String!
  vehicleTypes: [VehicleType!]!
}

type VehicleType {
  typeId: Int!
  typeName: String!
}

type Query {
  makes(limit: Int, offset: Int, name: String): [Make!]!
}
```

### Example queries

All makes (paginated):

```graphql
query {
  makes(limit: 10, offset: 0) {
    makeId
    makeName
    vehicleTypes {
      typeId
      typeName
    }
  }
}
```

Filter by name:

```graphql
query {
  makes(name: "TESLA") {
    makeId
    makeName
    vehicleTypes {
      typeId
      typeName
    }
  }
}
```

## Architecture docs

- [Ingestion pipeline](docs/ingestion-pipeline.md)
- [Error handling](docs/error-handling.md)
- [Logging](docs/logging.md)
- [Configuration](docs/configuration.md)

## Project layout

```
src/
  config/          # Zod-validated configuration
  common/          # Domain errors + global exception filter
  ingestion/       # vPIC client, XML→JSON transformer, orchestrator
  persistence/     # TypeORM entities + repository
  vehicles/        # GraphQL models, resolver, query service
```

## Notes on ingestion volume

The full NHTSA make list is ~11k entries. Local and Docker Compose defaults limit ingestion (`INGEST_MAKES_LIMIT`) so first boot stays practical. Set `INGEST_MAKES_LIMIT` empty / omit it in production to ingest everything, and raise `INGEST_CONCURRENCY` carefully to respect the public API.
