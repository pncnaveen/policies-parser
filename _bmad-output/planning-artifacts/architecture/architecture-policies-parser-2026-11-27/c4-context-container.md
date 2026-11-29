# C4 — Policies Parser

Companion to `ARCHITECTURE-SPINE.md`. Level 3+ component detail is left to implementation stories.

## Level 1 — System context

```mermaid
flowchart TB
  specialist["Support Specialist"]
  svc["Policies Parser\n(NestJS API)"]
  mongo[("MongoDB")]
  pm2["PM2\n(supervisor)"]

  specialist -->|"HTTP: upload, search, aggregate, message"| svc
  svc -->|"read/write policies, users, messages"| mongo
  pm2 -->|"autorestart on exit"| svc
  svc -.->|"exit when CPU > 70%"| pm2
```

| Element | Description |
| --- | --- |
| Support Specialist | Single operator; trusted network access; no v1 sign-in |
| Policies Parser | Backend service implementing PRD API surface |
| MongoDB | System of record for policies domain and message schedules |
| PM2 | External supervisor that restarts the Node process after CPU-driven exit |

## Level 2 — Containers

```mermaid
flowchart TB
  subgraph node["Node.js process (PM2-managed)"]
    api["HTTP API\nadapters/inbound"]
    app["Application\nuse cases + ports"]
    uploadW["Upload pipeline workers\nparse + validate + persist"]
    poll["Event delivery worker\n60s tick"]
    cpu["CPU monitor\n60s sample"]
    prisma["Prisma Mongo adapter\nrepositories"]
  end
  mongo[("MongoDB")]

  api --> app
  app --> prisma
  app --> uploadW
  uploadW --> mongo
  poll --> prisma
  cpu -->|"process.exit"| node
  prisma --> mongo
```

| Container | Responsibility |
| --- | --- |
| HTTP API | Multipart upload, query search, JSON aggregate, JSON message POST; PRD plain-text success bodies; policies failures as JSON `{ error, status }` per AD-6 |
| Application | Upload dispatch + await worker; message accept/reject; search/aggregate orchestration |
| Upload pipeline workers | Parse, validate, and persist uploads in `worker_threads`; own Mongo client for writes |
| Event delivery worker | Claim due Events (`processing`), insert Messages, mark Event `saved` |
| CPU monitor | Sample process CPU; trigger exit above 70% |
| Prisma Mongo adapter | Persistence for policy domain, Events, and Messages |

## Level 2 — Upload sequence (validate-then-persist)

```mermaid
sequenceDiagram
  participant C as HTTP controller
  participant U as UploadPolicies main
  participant W as UploadPipelineWorker
  participant R as PolicyUploadRepository

  C->>U: execute(file)
  U->>W: runPipeline(buffer)
  Note over W,R: worker thread only
  W->>W: parse entire file
  W->>W: validate all rows
  alt validation fail
    W-->>U: domain error
    U-->>C: 400 plain text
  else ok
    W->>R: persistNewPolicies
    R-->>W: insertedCount
    W-->>U: success count
    U-->>C: 200 plain text count
  end
```

## Level 2 — Message schedule sequence

```mermaid
sequenceDiagram
  participant C as HTTP controller
  participant A as AcceptMessage
  participant E as Events repo
  participant P as Event delivery worker
  participant M as Messages repo

  C->>A: execute(message, scheduleAt)
  A->>E: insert pending Event
  A-->>C: 200 acceptance body
  Note over P,M: each minute
  P->>E: find due Events not saved
  P->>E: status processing
  P->>M: insert eventId + message + insertedAt
  P->>E: status saved
```