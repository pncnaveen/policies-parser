# API surface — Policies Parser

Paths mount at service root (no global prefix). Upload and message success/error bodies are **exact plain text** from the table unless noted.

| Method and path | Success | Failure (HTTP 400 unless noted) |
| --- | --- | --- |
| `POST /policies/upload` | `201` — `{count} policies uploaded` | `invalid file type`, `missing required column`, `invalid date value` |
| `GET /policies/search?username={Username}` | `200` — JSON array of Policies | `username is required` |
| `GET /policies/aggregate` | `200` — JSON array of Users with `count` and `policies` | — |
| `POST /message` | `200` — `Message received and will be stored on the mentioned date` | `mentioned date is already past`, `Invalid date and time` |

Repeat upload of existing policy numbers: `201` with count excluding duplicates (not an error body).

## `POST /policies/upload`

- Multipart form with one file; field name and filename arbitrary.
- Extensions `.csv`, `.tsv`, `.xlsx` (case-insensitive); SheetJS parse with comma, tab, or first-sheet XLSX; same columns.
- Parsing on worker threads; response after parse, validate, and insert complete.

## `GET /policies/search`

Policy object fields: `policyNumber`, `policyStartDate`, `policyEndDate`, `categoryName`, `companyName`, `username` (dates `YYYY-MM-DD`). Unknown username: `200` and `[]`.

## `GET /policies/aggregate`

Per-user object: `username`, `dob`, `address`, `phoneNumber`, `state`, `zipCode`, `email`, `gender`, `userType`, `agentName`, `accountName`, `count`, `policies` (same Policy shape as search). Blank gender → `null`. Empty store → `[]`.

## `POST /message`

JSON body: `{ "message": string, "date": "YYYY-MM-DD", "time": "HH:mm" }` (UTC, minute resolution; seconds not accepted). Empty or missing message → `Invalid date and time`. On accept, only an **Event** with `pending` is created.