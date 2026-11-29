---
title: Policies Parser
status: final
created: 2026-11-27
updated: 2026-11-28T23:10
---

# PRD: Policies Parser

## 0. Document Purpose

This PRD is for the people who will design and build Policies Parser. It states behavior, exact API replies, and the data a Support Specialist can rely on. Features are grouped, and each functional requirement has a stable ID. Vocabulary is anchored in the Glossary. Inferred items are tagged `[ASSUMPTION]` and listed again in the Assumptions Index. Technical stack and file-column mapping live in `addendum.md`. The sample Policy File is `data-sheet.csv` at the project root. This PRD does not restate that file row by row.

## 1. Vision

Policies Parser is a backend service that lets a Support Specialist load an existing book of insurance policies from a CSV, TSV, or XLSX Policy File, then look those policies up by the person's first name.

A successful upload tells the Support Specialist how many Policy rows were actually inserted. A search returns that User's Policies as JSON. Aggregation returns every User, with a count of that User's Policies and the Policies themselves. A separate call accepts a Message and a future date and time, and the service writes that Message when that time arrives.

The service also watches CPU Utilization and restarts the Server when utilization rises above 70%.

## 2. Target User

### 2.1 Jobs To Be Done

- Load a bulk Policy File of existing people and policies and know, from the reply, how many Policies were stored.
- Find the Policies that belong to one person when the only key in hand is that person's first name.
- See every stored User, how many Policies each one has, and the Policies themselves.
- Leave a Message to be written at a specific future date and time, and know immediately that it was accepted.
- Keep using the service after the Server has restarted itself because CPU Utilization went above 70%.

### 2.2 Non-Users (v1)

- Policyholders. They do not sign in, upload files, or read Policies.
- Anyone who needs to edit, cancel, or delete a Policy after it is stored.

### 2.3 Key User Journeys

Internal, single-operator service. Journeys are the API sessions a Support Specialist actually runs.

- **UJ-1. Dana loads this month's policy file.**
  - **Persona + context:** Dana, a Support Specialist, has a CSV export of existing policies and needs them searchable.
  - **Entry state:** Dana has the service address and a `.csv`, `.tsv`, or `.xlsx` Policy File. No sign-in.
  - **Path:** Dana sends the file to `POST /policies/upload`. Parsing runs on worker threads. The request waits, and the reply is sent after insertion finishes.
  - **Climax:** The response body is `{count} policies uploaded`, and `{count}` equals the number of new Policy rows from that file.
  - **Resolution:** Those Policies are readable by Username.
  - **Edge case:** A Policy number that is already stored is skipped. Dana sees a count that excludes that row. A file whose extension is not `.csv`, `.tsv`, or `.xlsx` returns `invalid file type` and stores nothing.

- **UJ-2. Dana looks up one person by first name.**
  - **Persona + context:** Dana has a caller's first name and needs the policies on file.
  - **Entry state:** UJ-1 has already stored at least one User with that Username.
  - **Path:** Dana calls `GET /policies/search?username={Username}` for one person. When she needs the whole book grouped by person, she calls `GET /policies/aggregate`.
  - **Climax:** Search returns a JSON list of that User's Policies. Aggregation returns a JSON list of Users. Each element has that User, a count of that User's Policies, and the list of those Policies.
  - **Resolution:** Dana answers the caller from that payload.
  - **Edge case:** An unknown Username returns an empty policy list on search. An empty store returns an empty list from aggregation. A User with no Policies still appears, with `count` 0 and an empty `policies` list. Two rows with the same Username are one User, and the later row does not replace that User's stored fields.

- **UJ-3. Dana leaves a message for a later time.**
  - **Persona + context:** Dana needs a note written down at a specific future moment.
  - **Entry state:** Dana has the message text, a date, and a time.
  - **Path:** Dana sends them to `POST /message`.
  - **Climax:** The response body is JSON `{ "message": "Message received and will be stored on the mentioned date and time", "status": 200 }`. An Event is stored immediately; the Message record in Messages appears within 2 minutes after the Schedule Time minute begins.
  - **Resolution:** After a Server restart, a still-future Event is still delivered at the original Schedule Time.
  - **Edge case:** A past Schedule Time returns HTTP 400 with JSON `message` `mentioned date and time is already past`. A value the service cannot read as a date and time returns HTTP 400 with JSON `message` `Invalid date and time`. Nothing is scheduled in either case.

## 3. Glossary

- **Support Specialist** — The person who calls the API. The only actor in v1.
- **Server** — The running Policies Parser process.
- **Policy File** — One CSV, TSV, or XLSX upload containing one row per Policy. The filename may be anything. The extension decides the type.
- **Username** — The User's first name, taken from the Policy File column `firstname`. Search uses this value as the key. Aggregation groups Policies by User. In MongoDB the User collection stores this value in the field **`firstname`**; API query `username` and JSON **`username`** are the same string under the API name.
- **User** — One person identified by a Username. Holds date of birth, address, phone number, state, zip code, email, gender, and user type, plus the Agent and Account from the row that created the User.
- **Agent** — The named agent on a Policy File row. Identity is the agent name.
- **Account** — The named account on a Policy File row. Identity is the account name.
- **Policy Category** — The line of business named on a row. Identity is the category name.
- **Policy Carrier** — The company named on a row. Identity is the company name.
- **Policy** — One insurance policy. Identity is the policy number. It belongs to one User, one Policy Category, and one Policy Carrier, and it has a start date and an end date.
- **Message** — Text the Support Specialist submits to be stored at a later time. When due, it is stored as a row in the **Messages** collection with the text, an **insertion time** (`insertedAt`), and **`eventId`** pointing at the source Event (unique — at most one Messages row per Event).
- **Event** — A scheduled request to store a Message. Created on `POST /message` in the **Events** collection with the message text, Schedule Time, and status (`pending`, `processing`, or `saved`).
- **Schedule Time** — The UTC date and clock time at minute resolution (`HH:mm`). Delivery is due when that minute begins. The Messages row is written within 2 minutes after that minute begins.
- **CPU Utilization** — The percentage of CPU in use by the Server process, read as one instantaneous sample every 60 seconds.

## 4. Features

### 4.1 Policy File upload

**Description:** A Support Specialist submits one Policy File. The service creates Agent, User, Account, Policy Category, Policy Carrier, and Policy records from the mapped columns, then reports how many Policies were inserted. Columns outside that mapping are ignored. Realizes UJ-1. Column-to-field mapping is in `addendum.md`. The same agent name, account name, category name, or company name is stored once and reused. The first row that introduces a Username creates the User and its Agent and Account links. A later row with the same Username does not create a second User and does not change the stored User fields.

**Functional Requirements:**

#### FR-1: Upload a Policy File

A Support Specialist can submit a CSV, TSV, or XLSX Policy File to `POST /policies/upload`. Realizes UJ-1.

**Consequences (testable):**
- The request is multipart form data with one file. The multipart field name is not fixed, and the filename may be anything.
- The extension must be `.csv`, `.tsv`, or `.xlsx`. Letter case is ignored. Any other extension returns HTTP 400 and Policies API error JSON (§5) with `error` `invalid file type`, and no records are written.
- `.csv`, `.tsv`, and `.xlsx` are parsed with [SheetJS](https://sheetjs.com/) (`xlsx` npm package) in the upload worker. The extension selects comma field separator, tab field separator, or first worksheet respectively; all use the same mapped columns.
- Mapped column headers are matched **case-insensitively** to the canonical names in `addendum.md` (e.g. `Firstname` satisfies `firstname`). Letter case in the header row does not matter; the name must still correspond to a mapped column. When a mapped column header is missing after that match, the file is rejected. The response is HTTP 400 and Policies API error JSON (§5) with `error` `missing required column`, and no records are written.
- Parsing runs on worker threads. The HTTP reply is sent after parsing and insertion finish.
- On success the HTTP status is 201 and the exact plain-text body is `{count} policies uploaded`, where `{count}` is a non-negative integer.
- The sample file `data-sheet.csv`, loaded into an empty store, produces the body `1198 policies uploaded`.
- A readable Policy File that inserts nothing produces the body `0 policies uploaded` and HTTP 201.
- Unhandled failures return HTTP 500 and Policies API error JSON (§5) with `error` `Internal server error`.

#### FR-2: Insert only new Policies

A Policy number that is already stored is left unchanged, and that row is not part of `{count}`.

**Consequences (testable):**
- Uploading the same Policy File twice: the first response counts every inserted Policy; the second response is `0 policies uploaded`.
- A file that mixes new and existing policy numbers inserts only the new ones. `{count}` equals the new ones.
- Agent, User, Account, Policy Category, and Policy Carrier records already stored for an existing policy number stay as they are.

#### FR-3: Skip a row that cannot identify a Policy or a User

A data row with an empty policy number or an empty Username is skipped, stores nothing for that row, and is not part of `{count}`. Other rows in the same file are still inserted.

**Consequences (testable):**
- One blank policy number among otherwise valid rows reduces `{count}` by one and does not fail the file.
- The response for that file is still `{count} policies uploaded`.
- A missing mapped column header is a rejected file under FR-1, not a skipped row.

#### FR-3a: Reject a required date that is missing or unreadable

On any data row, `dob`, `policy_start_date`, and `policy_end_date` are required calendar dates. If any of those mapped cells is empty or not readable as a calendar date, the upload fails.

**Consequences (testable):**
- The response is HTTP 400 and Policies API error JSON (§5) with `error` `invalid date value`.
- No records from that file are written.
- A row with a valid policy number and Username still triggers this rule when a required date cell fails.

### 4.2 Policy search

**Description:** A Support Specialist retrieves the Policies for one Username. Realizes UJ-2. The match is exact and case-sensitive.

**Functional Requirements:**

#### FR-4: Search Policies by Username

A Support Specialist can call `GET /policies/search?username={Username}` and receive that User's Policies as a JSON list. Realizes UJ-2.

**Consequences (testable):**
- A known Username returns HTTP 200 and a JSON array. Each element is one Policy: `policyNumber`, `policyStartDate`, `policyEndDate`, `categoryName`, `companyName`, `username`.
- Dates are the stored calendar dates, `YYYY-MM-DD`.
- The array contains every Policy linked to that User and no Policy linked to a different User.
- A known Username with zero linked Policies returns HTTP 200 and an empty array.
- An unknown Username (including case mismatch) returns HTTP 404 and Policies API error JSON (§5) with `error` `user not found`.
- A missing or empty `username` query parameter returns HTTP 400 and Policies API error JSON (§5) with `error` `username is required`.
- Unhandled failures return HTTP 500 and Policies API error JSON (§5) with `error` `Internal server error`.

### 4.3 User policy aggregation

**Description:** A Support Specialist retrieves every stored User grouped with that User's Policies. The service looks up Users and Policies and groups Policies under the User they belong to. Realizes UJ-2.

**Functional Requirements:**

#### FR-5: Aggregate Users with their Policies

A Support Specialist can call `GET /policies/aggregate` and receive the grouped list. Realizes UJ-2.

**Consequences (testable):**
- The response is HTTP 200 and a JSON array.
- Each element is one User plus `count` and `policies`. `count` equals the number of Policies in `policies`.
- The User fields are `username`, `dob`, `address`, `phoneNumber`, `state`, `zipCode`, `email`, `gender`, `userType`, `agentName`, and `accountName`. `policies` uses the same Policy fields as FR-4.
- Every stored User appears once. A User with no Policies has `count` 0 and an empty `policies` list.
- Upload creates a User only on a row that also inserts a Policy. The zero-policy case is a read of stored data, not a state the upload produces.
- Every Policy appears under exactly one User, the User it is linked to.
- An empty store returns an empty array.
- A blank gender in the Policy File is returned as `null`.
- The call takes no Username parameter.
- Unhandled failures return HTTP 500 and Policies API error JSON (§5) with `error` `Internal server error`.

### 4.4 Scheduled Message

**Description:** A Support Specialist submits a Message and a Schedule Time. The service answers immediately and records an Event. Scheduling uses minute resolution only; seconds are not accepted. The Messages row is written within 2 minutes after the Schedule Time minute begins. Realizes UJ-3. The request JSON is `{ "message": string, "date": "YYYY-MM-DD", "time": "HH:mm" }`. The Schedule Time is UTC.

**Functional Requirements:**

#### FR-6: Accept a future Message

A Support Specialist can call `POST /message` with a Message and a future Schedule Time. Realizes UJ-3.

**Consequences (testable):**
- A Schedule Time whose UTC minute is not before the current UTC minute, readable date and time, and a non-empty Message return HTTP 200 and JSON `{ "message": "Message received and will be stored on the mentioned date and time", "status": 200 }`.
- On accept, the service inserts one **Event** with `status: pending` (message text and Schedule Time). It does not insert a **Messages** row yet.
- No **Messages** row exists before the Schedule Time minute begins.
- Within 2 minutes after the Schedule Time minute begins, the service stores one **Messages** row with `eventId` (the Event’s id), the message text, and `insertedAt` set to the UTC date and time of that write. The Event’s status becomes `saved`. At most one Messages row exists per `eventId`, including after retries or restart.
- Between claim and completion the Event may be `processing`. The reply does not wait for the Messages row.

#### FR-7: Reject a bad Schedule Time

A Schedule Time in the past, or a date or time the service cannot read, is not scheduled.

**Consequences (testable):**
- When the Schedule Time minute is strictly before the current UTC minute, the response is HTTP 400 and JSON `{ "message": "mentioned date and time is already past", "status": 400 }`.
- When `date` or `time` is missing, when `time` is not `HH:mm` at minute resolution, when either value is not a real calendar date and clock time, or when the Message is missing, empty, or whitespace-only, the response is HTTP 400 and JSON `{ "message": "Invalid date and time", "status": 400 }`.
- Neither case writes an Event or a Messages row.

#### FR-8: Keep a pending Event across a restart

An Event that has been accepted (`pending` or `processing`, not yet `saved`) is delivered at the original Schedule Time after the Server restarts.

**Consequences (testable):**
- Accept a Message, restart the Server before the Schedule Time, and the Messages row appears within 2 minutes after the original Schedule Time minute begins.
- If the Server is down when the Schedule Time minute begins, the Messages row is written within 2 minutes after the Server is up. That late write is not rejected as a past date. The past-date reply applies only to `POST /message`.

### 4.5 CPU restart

**Description:** The Server watches CPU Utilization and restarts itself when utilization rises above 70%. This is independent of upload, search, and scheduling.

**Functional Requirements:**

#### FR-9: Restart above 70 percent CPU

The Server restarts when CPU Utilization goes above 70%.

**Consequences (testable):**
- CPU Utilization is one instantaneous sample of the Server process, read every 60 seconds. One sample strictly above 70% stops the Server process. A sample at or below 70% does not. A supervisor outside the process starts it again.
- After the restart, stored Policies and Events not yet `saved` are still available (FR-4, FR-5, FR-8).
- Policies already inserted during an upload that is interrupted by a restart remain stored. The Support Specialist may receive no upload response for that request.

## 5. API Surface

Paths are mounted at the service root. There is no extra global prefix. Search and aggregation success responses are JSON arrays. Upload **success** remains plain text per FR-1. **`POST /message`** success and failure bodies are JSON per FR-6 and FR-7.

**Policies API error JSON** — For failed `POST /policies/upload`, failed `GET /policies/search`, and failed `GET /policies/aggregate`, the body is JSON `{ "error": string, "status": number }` where `status` equals the HTTP status code and `error` is the exact message string named in the table below (or `Internal server error` for HTTP 500).

**Message API JSON** — For `POST /message`, the body is JSON `{ "message": string, "status": number }` where `status` equals the HTTP status code and `message` is the exact string named in the table below (or `Internal server error` for HTTP 500).

| Method and path | Success body | Failure body |
| --- | --- | --- |
| `POST /policies/upload` | `201` plain text: `{count} policies uploaded` | `400` JSON: `invalid file type`, `missing required column`, or `invalid date value`; `500` JSON: `Internal server error` |
| `GET /policies/search?username={Username}` | JSON array of Policies | `400` JSON: `username is required`; `404` JSON: `user not found`; `500` JSON: `Internal server error` |
| `GET /policies/aggregate` | JSON array of Users, each with `count` and `policies` | `500` JSON: `Internal server error` |
| `POST /message` | `200` JSON: `message` `Message received and will be stored on the mentioned date and time` | `400` JSON: `message` `mentioned date and time is already past` or `Invalid date and time`; `500` JSON: `message` `Internal server error` |

A second upload of an already stored policy number is a success response whose count excludes that row. It is not an error body.

## 6. Cross-Cutting Quality

- **Persistence.** Policies, Users, and related records remain available after a restart. Events not yet `saved` survive a restart (FR-8).
- **Upload work.** Policy File parsing runs on worker threads and the upload response waits for the result (FR-1).
- **CPU.** CPU Utilization is read every 60 seconds. One reading above 70% restarts the Server (FR-9).
- **Access.** Any caller who can reach the Server can upload, search, aggregate, and schedule. There is no sign-in, token, or role check in v1.
- **Time.** Schedule Time is UTC at minute resolution. The Messages row is written within 2 minutes after that minute begins. `insertedAt` on Messages is the full UTC timestamp of the write. Stored policy dates are calendar dates with no time of day.

## 7. Data Handling

A Policy File contains personal details: name, date of birth, address, phone, email, and gender. v1 stores those fields. Aggregation returns them with the User. Search returns that User's Policies.

Records are kept until an operator clears the database. The service does not expire, anonymize, or export them. Access control is the network in front of the Server, because v1 does not authenticate callers.

Policy File columns outside the mapping in `addendum.md` are not stored. That includes premium amount.

## 8. Non-Goals

- A user interface, sign-in, or accounts for Support Specialists.
- Editing, replacing, or deleting a stored Policy, User, Agent, Account, Policy Category, or Policy Carrier.
- Using email, phone, or account name as the Username.
- A list, search, or cancel API for Messages.
- Premium sums or other rollups beyond each User's Policy count.
- Storing Policy File columns that are outside the mapping in `addendum.md`.

## 9. MVP Scope

### 9.1 In Scope

- `POST /policies/upload` for CSV, TSV, and XLSX, worker-thread parsing, inserted-row count, skip of existing policy numbers.
- `GET /policies/search` keyed by first name, and `GET /policies/aggregate` grouping each User with a Policy count and that User's Policies.
- `POST /message` with a future write and the stated error bodies.
- Restart when CPU Utilization rises above 70%, without losing stored Policies or accepted future Events.
- The stored collections in `addendum.md` (policy domain, Events, Messages) and the column mapping there.

### 9.2 Out of Scope for MVP

- Authentication and a caller interface. The caller is trusted for v1.
- Update and delete of stored records.
- Message management beyond the single scheduled write.
- Policy File columns outside the mapped set, including premium amount.

## 10. Success Metrics

**Primary**

- **SM-1:** On a fresh store, `data-sheet.csv` returns `1198 policies uploaded`, and a following search for a Username from that file returns that User's Policies. Validates FR-1, FR-4.
- **SM-2:** A second upload of the same file returns `0 policies uploaded`, and the stored Policy count stays 1198. Validates FR-2.
- **SM-3:** After that fresh load, `GET /policies/aggregate` returns one element per stored User. Each `count` equals the number of that User's Policies, and the sum of the counts is 1198. Validates FR-5.

**Secondary**

- **SM-4:** A Message accepted for a time five minutes ahead has an Event immediately and a Messages row only after that Schedule Time minute begins, within 2 minutes of it, including when the Server restarts in between. Validates FR-6, FR-8.
- **SM-5:** A CPU Utilization sample of the Server process above 70% on the 60-second check restarts the Server, and a search after restart still returns stored Policies. Validates FR-9, FR-4.

**Counter-metrics (do not optimize)**

- **SM-C1:** Do not increase the uploaded count by inserting a policy number that is already stored. A higher count on a repeat upload fails SM-2.
- **SM-C2:** Do not raise the restart threshold to protect an in-flight upload. A sample of Server-process CPU strictly above 70% still restarts the Server.

## 11. Open Questions

None.

## 12. Assumptions Index

None.
