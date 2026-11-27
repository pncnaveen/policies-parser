# Reconcile `data-sheet.csv`

Source: `data-sheet.csv` at the project root. Compared with `prd.md` and `addendum.md`. Neither of those files was edited.

## What the sheet contains

1,198 data rows, 28 columns, no short rows, no duplicate full rows. Every row has a policy, a person string, an email, a phone, dates, a premium, an agent, a producer, and a CSR.

Columns, with blank counts and distinct nonempty values:

| Column | Blank | Distinct nonempty | What the values are |
| --- | --- | --- | --- |
| `agent` | 0 | 3 | Alex Watson 458, John Snow 398, Rita Ora 342 |
| `userType` | 0 | 1 | `Active Client` on every row |
| `policy_mode` | 0 | 2 | `12` (668) or `6` (530) |
| `producer` | 0 | 50 | A person name on every row. 48 names appear 24 times, 2 appear 23 times. All 50 names appear under all 3 agents |
| `policy_number` | 0 | 1,198 | 12-character `A–Z` / `0–9` token, unique |
| `premium_amount_written` | 1,198 | 0 | Empty on every row |
| `premium_amount` | 0 | 962 | A positive number on every row, from 100 to 133,736. Median about 827. Package rows sit higher (median about 7,285) |
| `policy_type` | 0 | 2 | `Single` 1,072, `Package` 126 |
| `company_name` | 0 | 46 | Carrier name. Six Nationwide names also exist with a `_Copy` suffix (651 rows) |
| `category_name` | 0 | 19 | Line of business. Largest: Personal Auto 529, Homeowners 232, Commercial Package 126 |
| `policy_start_date` | 0 | 344 | `YYYY-MM-DD`, 2018-02-23 through 2019-07-19 |
| `policy_end_date` | 0 | 316 | `YYYY-MM-DD`, 2019-02-23 through 2020-07-19. Always after the start |
| `csr` | 0 | 66 | A person name on every row. All 66 names appear under all 3 agents |
| `account_name` | 0 | 1,193 | Always contains `&`. 1,193 rows include the `firstname` string inside this name. 5 names are reused by a second, different person whose name is not in the string |
| `email` | 0 | 1,149 | Present on every row. 47 addresses repeat (49 extra rows). Each repeated address belongs to different `firstname` values, never the same person twice |
| `gender` | 463 | 2 | `Male` 407, `Female` 328, otherwise blank |
| `firstname` | 0 | 1,198 | Unique. Zero single-token values. 1,184 are two tokens, 14 are longer. 15 are all capitals, 1 is all lowercase (`larry mcfadden`). A few are not a person: a pharmacy name, a truncated “Dba” string, “Cassandra not known”, and a two-person name joined by `&` |
| `city` | 18 | 96 | Locality, separate from the street. Same place is spelled in different cases (`Winston Salem` / `WINSTON SALEM`, and the same for other towns) |
| `account_type` | 0 | 2 | `Personal` 847, `Commercial` 351. This does not follow `category_name` (Personal Auto includes Commercial rows; Homeowners includes a Commercial row) |
| `phone` | 0 | 1,064 | 923 bare 10-digit numbers, 269 `(###) ###-####`, 6 with an extension. 62 numbers are shared by more than one `firstname` |
| `address` | 18 | 774 | Street only. The city is not in this string. 255 streets are shared by more than one `firstname` |
| `state` | 18 | 8 | `NC` 1,161, plus TN, VA, NH, IL, IN, SC, CO |
| `zip` | 18 | 742 | Mostly ZIP+4 (1,117). 60 are five digits. 3 rows are the placeholder `27104-____` |
| `dob` | 0 | 402 | `YYYY-MM-DD`, 1930-02-05 through 1999-03-09. Heavy repeats (47 rows share 1960-01-23) |
| `primary` | 1,198 | 0 | Empty |
| `Applicant ID` | 1,198 | 0 | Empty |
| `agency_id` | 1,198 | 0 | Empty |
| `hasActive ClientPolicy` | 1,198 | 0 | Empty |

The 18 blank location rows are the same rows: `city`, `address`, `state`, and `zip` are blank together. Phone, email, and date of birth are still filled.

`policy_mode` matches the date span on every row. Mode `6` is 181–184 days (530 rows). Mode `12` is 365 or 366 days (668 rows). `policy_type` `Package` is exactly the 126 Commercial Package rows. Every other category is `Single`.

Because `firstname` and `policy_number` are both unique and both filled, this file is one policy per person string.

## What the PRD and addendum already capture

The addendum profiles this file: 1,198 rows, unique `policy_number`, 3 agents, 46 companies, 19 categories, 1,193 account names, 1,149 emails with 49 extra rows on a repeated address, unique `firstname`, gender blank on 463 rows, the four location columns blank on 18 rows, and `premium_amount_written`, `primary`, `Applicant ID`, `agency_id`, and `hasActive ClientPolicy` blank on every row. It states `userType` is `Active Client` on every row, lists all 28 headers, and says there is no separate username or user id column.

The mapped fields match the PRD glossary and FR-1 through FR-5: `firstname` as Username, `userType`, `dob`, `address`, `phone`, `state`, `zip`, `email`, `gender`, `agent`, `account_name`, `category_name`, `company_name`, `policy_number`, `policy_start_date`, `policy_end_date`. The same agent, account, category, or company name is stored once. The first row for a Username creates the User and does not get overwritten later. Unmapped columns are ignored. The PRD names premium amount as one of those ignored columns, and it sets the fresh-load success text to `1198 policies uploaded`.

Search is an exact, case-sensitive Username match and returns policy number, both dates, category, company, and username. Aggregation returns the User fields above plus agent, account, policy count, and policies. A blank gender is `null`. Dates are calendar dates `YYYY-MM-DD`. Empty policy number or empty Username would skip a row; this file has neither.

Message scheduling, CPU restart, stack, and worker-thread upload are not facts about this sheet. They are unchanged by it.

## Gaps

1. **`firstname` is not a given name.** The PRD calls Username “the person’s first name” and says lookup is by first name. In the sheet every value has at least two tokens, 15 are all capitals, one is all lowercase, and a few are a business, a truncated trade name, or two people. Exact match is on that whole string. A search for the leading token alone matches nobody.

2. **This file never has two policies for one Username, and repeated contact fields are different people.** Both keys are unique, so a load yields 1,198 Users and 1,198 Policies, and every aggregate count is 1. The rule that a later row must not change a User has no row to apply to. The 47 repeated emails, 62 repeated phones, and 255 repeated streets each join different `firstname` values. Five `account_name` values are shared by two different people, and the second person’s name is not in the account string. Storing an Account by that name joins those pairs. The addendum counts the distinct values and does not say the repeats are different people.

3. **`policy_mode` and `policy_type` are filled codes, and the documents drop them with no description.** Mode `6` is the half-year term and mode `12` is the one-year term, matching start and end on every row. `Package` is only Commercial Package (126 rows); every other line is `Single`. The stored dates keep the span, and the category keeps the line, but the codes themselves are only in the ignored-column list.

4. **The premium that exists is `premium_amount`, and it is on every row.** Values run from 100 to 133,736, with 962 distinct numbers. `premium_amount_written` is the column that is empty. The addendum records the empty column. The PRD folds “premium amount” into columns that are not stored, and neither document records that `premium_amount` is complete.

5. **The personal-versus-commercial split and the carrier suffix are in the sheet, and the stored fields do not keep them.** `account_type` is `Personal` or `Commercial` on every row and does not follow `category_name`. The stored user type is the constant `Active Client`. Six Nationwide carriers appear both as a plain name and as the same name plus `_Copy` (651 rows on the suffix). Identity by company name stores those as twelve carriers. `city` is its own column on 1,180 rows, and the stored `address` is the street only, so the returned address has no locality even when the sheet has one.
