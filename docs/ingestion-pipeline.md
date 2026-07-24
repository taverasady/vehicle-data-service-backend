# Ingestion pipeline

```mermaid
sequenceDiagram
    participant App as NestJS App
    participant Ingest as IngestionService
    participant Vpic as VpicClient
    participant NHTSA as NHTSA vPIC API
    participant XF as Transformer
    participant DB as PostgreSQL

    App->>Ingest: onModuleInit (optional)
    Ingest->>DB: countMakes()
    alt data exists and force=false
        Ingest-->>App: skip
    else ingest
        Ingest->>Vpic: getAllMakes()
        Vpic->>NHTSA: GET getallmakes?format=XML
        NHTSA-->>Vpic: XML
        Vpic->>XF: transformMakesXml
        XF-->>Vpic: MakeDto[]
        Vpic-->>Ingest: MakeDto[]
        loop bounded concurrency workers
            Ingest->>Vpic: getVehicleTypesForMakeId(makeId)
            Vpic->>NHTSA: GET GetVehicleTypesForMakeId/{id}
            NHTSA-->>Vpic: XML
            Vpic->>XF: transformVehicleTypesXml
            XF-->>Vpic: VehicleTypeDto[]
            Vpic-->>Ingest: VehicleTypeDto[]
            Ingest->>DB: upsertMakeWithTypes
        end
    end
```

## Stages

1. **Fetch makes** — HTTP GET against `VPIC_BASE_URL/getallmakes?format=XML` with timeout, retries, and exponential backoff.
2. **Transform makes** — `fast-xml-parser` converts XML into `{ makeId, makeName }[]`.
3. **Optional limit** — `INGEST_MAKES_LIMIT` slices the list (default 25 in non-production).
4. **Fetch types** — worker pool (`INGEST_CONCURRENCY`) requests vehicle types per make.
5. **Transform types** — XML becomes `{ typeId, typeName }[]`.
6. **Persist** — transactional upsert of the make, replace of that make's vehicle types.
7. **Resilience** — a single make failure is logged and skipped; remaining makes continue.

Startup ingestion is fire-and-forget so the GraphQL server can accept traffic while data loads.
