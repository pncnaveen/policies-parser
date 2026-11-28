# Addendum: Policies Parser

User-supplied technical constraints captured during discovery. These do not belong in the PRD narrative; architecture and implementation skills should read them here.

## Stack (user-stated, non-negotiable)

- Runtime and framework: Node.js, NestJS
- Database: MongoDB
- ORM: Prisma
- Architecture style: hexagonal (ports and adapters)

## Mechanisms the user named

- Policy file ingest (`POST /policies/upload`) must run on worker threads. Accepted extensions: `.csv`, `.tsv`, and `.xlsx`. The filename and the multipart field name may be anything. The user has a CSV dataset of policies mapped to users.
- CPU utilization is one instantaneous sample of the server process, read every 60 seconds. One sample strictly above 70% stops the process. A supervisor outside the process starts it again.
- A worker scheduler persists a message to the database at a caller-supplied date and time (`POST /message`).

## Policy file parsing

- **Column headers:** Match canonical names in the mapping table below **case-insensitively** (Unicode case fold). `FIRSTNAME`, `Firstname`, and `firstname` are equivalent. Unmapped columns are ignored regardless of header casing. This applies to CSV, TSV, and XLSX. `GET /policies/search` **username** matching stays case-sensitive per the PRD.
- **Parse library:** [SheetJS](https://sheetjs.com/) (`xlsx` npm package) for `.csv`, `.tsv`, and `.xlsx` in the upload worker. Comma vs tab vs workbook first sheet is determined by file extension; same column set for all three.

## Source file profile (`data-sheet.csv`)

1,198 data rows. Every `policy_number` is unique. 3 distinct `agent` values. 46 distinct `company_name` values. 19 distinct `category_name` values. 1,193 distinct `account_name` values. 1,149 distinct `email` values, with 49 rows sharing an email already seen. `firstname` is unique on every row. `gender` is blank on 463 rows. `city`, `address`, `state`, and `zip` are blank on 18 rows. `premium_amount_written`, `primary`, `Applicant ID`, `agency_id`, and `hasActive ClientPolicy` are blank on every row. `userType` is `Active Client` on every row.

Columns present in the file:

`agent`, `userType`, `policy_mode`, `producer`, `policy_number`, `premium_amount_written`, `premium_amount`, `policy_type`, `company_name`, `category_name`, `policy_start_date`, `policy_end_date`, `csr`, `account_name`, `email`, `gender`, `firstname`, `city`, `account_type`, `phone`, `address`, `state`, `zip`, `dob`, `primary`, `Applicant ID`, `agency_id`, `hasActive ClientPolicy`

The six collections named earlier do not list `policy_mode`, `producer`, `premium_amount_written`, `premium_amount`, `policy_type`, `csr`, `city`, `account_type`, `primary`, `Applicant ID`, `agency_id`, or `hasActive ClientPolicy`. The product Username is the `firstname` column. The file has no separate username or user id column.

## Column mapping used by the draft

Confirmed mapping:

| CSV column | Stored as |
| --- | --- |
| `firstname` | User `firstname` (search key; API JSON field name is `username`) |
| `userType` | User type |
| `dob` | User date of birth |
| `address` | User address |
| `phone` | User phone number |
| `state` | User state |
| `zip` | User zip code |
| `email` | User email |
| `gender` | User gender |
| `agent` | Agent name |
| `account_name` | Account name |
| `category_name` | Policy Category name |
| `company_name` | Policy Carrier name |
| `policy_number` | Policy number |
| `policy_start_date` | Policy start date |
| `policy_end_date` | Policy end date |

A User keeps a link to the Agent and the Account from the same row. A Policy keeps a link to its User, Policy Category, and Policy Carrier. The same agent name, account name, category name, or company name is stored once and reused. The first row for a Username creates the User. A later row with the same Username does not create a second User and does not change the stored User fields. Columns not in this table are ignored. `POST /message` writes **Events** only; a worker delivers **Messages** when due. Upload parsing must use worker threads.

## Collections the user named

| Collection | Fields |
| --- | --- |
| Agent | Agent Name |
| User | firstname, DOB, address, phone number, state, zip code, email, gender, userType, agentId, accountId |
| User's Account | Account Name |
| Policy Category (LOB) | category_name |
| Policy Carrier | company_name |
| Policy Info | policy number, policy start date, policy end date, policy category collection id, company collection id, user id |
| Events | message, schedule time (UTC minute), status (`pending` \| `processing` \| `saved`) |
| Messages | eventId (unique, source Event id), message (from Event), insertedAt (UTC timestamp when written) |
