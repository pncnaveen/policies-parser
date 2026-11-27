# Reconciliation: original product brief

Source: the original product brief for Policies Parser (backend, stack, four calls, six collections, support-staff bulk load). Compared with `prd.md` and `addendum.md`. Neither source file was edited.

## Captured

- Backend that parses an insurance Policy File, stores the rows, and exposes APIs. Vision, UJ-1, FR-1–FR-5, and the API table.
- Stack is only in the addendum: Node.js, NestJS, MongoDB, Prisma, Redis, hexagonal (ports and adapters). The PRD body points at the addendum for stack and column mapping.
- `POST /policies/upload` accepts `.csv` and `.xlsx`, and parsing runs on worker threads (FR-1, addendum). `.tsv` is an added, recorded type. The filename and the multipart field name may be anything. The HTTP reply waits until parsing and insertion finish.
- `GET /policies/search?username=` returns a JSON array of that User's Policies (FR-4). Username is the `firstname` column.
- Scheduled write: `POST /message` takes a message plus a date and a time. A worker scheduler writes the Message when that time arrives (FR-6, FR-8, addendum). Schedule Time is UTC, as `date` `YYYY-MM-DD` and `time` `HH:mm`.
- CPU Utilization above 70% restarts the Server (FR-9). At or below 70% does not.
- Six collections and their fields are in the addendum collections table and the column map: Agent (agent name); User (first name, DOB, address, phone, state, zip, email, gender, userType); User's Account (account name); Policy Category / line of business (`category_name`); Policy Carrier (`company_name`); Policy Info (policy number, start date, end date, category id, company id, user id). A User keeps the Agent and Account from the row that created that User. A Policy keeps links to its User, Policy Category, and Policy Carrier. The same agent, account, category, or company name is stored once.
- The caller is a Support Specialist loading a bulk file of existing people and policies. Policyholders do not sign in, upload, or read Policies. The data-model User is the person on the row, identified by first name.

## Recorded replacements

These early wordings are specified in the current PRD. They are retained here so they are not reread as missing.

- Aggregation by user was sketched as `GET policies/user/:userId`. The PRD records `GET /policies/aggregate`: every stored User once, with `count` and that User's Policies, and no user id or username parameter (FR-5, UJ-2). Lookup of one person remains `GET /policies/search?username=`.
- Real-time CPU watching is recorded as one reading every 60 seconds. One reading above 70% stops the Server process (FR-9, addendum).
- Later success behavior is recorded on the FRs: `{count} policies uploaded`, skip of a policy number that is already stored, `invalid file type`, `missing required column`, the Message acceptance text, `mentioned date is already past`, and `Invalid date and time` for an unreadable schedule.

## Gaps

1. **Redis has no duty.** The addendum requires Redis as a cache / supporting store, then states that the PRD assigns it no product behavior. Nothing says what is cached, when a cache entry is dropped, or how a cache stays coherent with MongoDB after an upload or a restart. Pending schedules must survive a restart, and the addendum leaves that store as an implementation choice, with Redis excluded from product behavior.

2. **Blank or unreadable mapped cells have no store rule.** FR-3 skips only an empty policy number or an empty Username. Blank gender is stored as `null` (FR-5). The source profile has blank `address`, `state`, and `zip` on 18 rows, and the PRD never says whether those cells are stored empty, stored null, or skip the row. Policy dates are returned as `YYYY-MM-DD`, and a cell that cannot become a calendar date (including an XLSX date serial) has no skip, reject, or store outcome. DOB has no response format. Extension letter case is ignored; a header that differs only by letter case has no match rule.

3. **CPU restart does not close inside the product.** The brief requires the server to restart above 70% utilization. FR-9 and the addendum stop the process and hand the start to a supervisor outside the process. That supervisor is not named, installed, or listed in scope. The jobs-to-be-done line still says the Server has restarted itself. After a sustained reading above 70%, nothing says how soon the supervisor may start the process again, so a restart loop is open.

4. **A missing message is reported as a bad date.** The brief accepts a message and a date and time as separate inputs. FR-7 returns `Invalid date and time` both when the clock value cannot be read and when the message is missing or empty. The caller cannot tell which input failed, and no Message record is written in either case.
