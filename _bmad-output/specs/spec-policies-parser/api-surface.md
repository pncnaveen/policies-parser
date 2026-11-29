# API surface — Policies Parser

Paths mount at service root (no global prefix). **`POST /policies/upload` success** remains **exact plain text** from the table. **`POST /policies/upload` failures**, **`GET /policies/search` failures**, and **`GET /policies/aggregate` failures** use JSON: `{ "error": string, "status": number }` where `status` matches the HTTP status code. **`POST /message`** success and failure bodies use JSON: `{ "message": string, "status": number }` where `status` matches the HTTP status code.

| Method and path | Success | Failure |
| --- | --- | --- |
| `POST /policies/upload` | `201` — `{count} policies uploaded` (plain text) | `400` JSON — `invalid file type`, `missing required column`, `invalid date value`; `500` JSON — `Internal server error` |
| `GET /policies/search?username={Username}` | `200` — JSON array of Policies | `400` JSON — `username is required`; `404` JSON — `user not found`; `500` JSON — `Internal server error` |
| `GET /policies/aggregate?page=&limit=` | `200` — JSON `{ items, page, limit, total }` (Users with `count` and `policies`) | `400` JSON — invalid `page` / `limit`; `500` JSON — `Internal server error` |
| `POST /message` | `201` JSON — `message`: `Message received and will be stored on the mentioned date and time` | `400` JSON — `message`: `mentioned date and time is already past` or `Invalid date and time`; `500` JSON — `message`: `Internal server error` |

Repeat upload of existing policy numbers: `201` with count excluding duplicates (not an error body).

## `POST /policies/upload`

- Multipart form with one file; field name and filename arbitrary.
- Extensions `.csv`, `.tsv`, `.xlsx` (case-insensitive); SheetJS parse with comma, tab, or first-sheet XLSX; same columns.
- Parsing on worker threads; response after parse, validate, and insert complete.

## `GET /policies/search`

Policy object fields: `policyNumber`, `policyStartDate`, `policyEndDate`, `categoryName`, `companyName`, `username` (dates `YYYY-MM-DD`). Unknown username: `404` with `user not found`. User exists with zero policies: `200` and `[]`.

## `GET /policies/aggregate`

Optional query: `page` (default `1`, positive integer), `limit` (default `50`, max `200`). Success body:

```json
{ "items": [ /* User aggregate objects */ ], "page": 1, "limit": 50, "total": 1198 }
```

Each **item**: `username`, `dob`, `address`, `phoneNumber`, `state`, `zipCode`, `email`, `gender`, `userType`, `agentName`, `accountName`, `count`, `policies` (same Policy shape as search). Blank gender → `null`. Empty store → `items: []`, `total: 0`.

## `POST /message`

**Request:** JSON `{ "message": string, "date": "YYYY-MM-DD", "time": "HH:mm" }` (UTC, minute resolution; seconds not accepted). Non-empty trimmed `message`; whitespace-only counts as invalid.

**Response shape:** `{ "message": string, "status": number }` — `status` always equals the HTTP status code.

| HTTP | `message` value (exact) |
| --- | --- |
| `201` | `Message received and will be stored on the mentioned date and time` |
| `400` | `mentioned date and time is already past` (schedule minute strictly before current UTC minute) |
| `400` | `Invalid date and time` (missing/bad `date` or `time`, empty/whitespace message, unreadable calendar time, seconds in `time`) |
| `500` | `Internal server error` (unhandled server fault) |

Schedule minute **not before** current UTC minute is accepted; current minute is allowed. On accept, only one **Event** with `status: pending` is created — no **Messages** row until the delivery worker sees `scheduleAt` minute ≤ current UTC minute.