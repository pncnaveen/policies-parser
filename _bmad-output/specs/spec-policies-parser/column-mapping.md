# Policy File column mapping

## Header matching

Canonical names are in the table below. The upload parser resolves headers **case-insensitively** (Unicode case fold / `toLowerCase` on header text). `Firstname`, `FIRSTNAME`, and `firstname` are the same column. Extra columns whose names do not match any canonical name (after case fold) are ignored. If any canonical name has no matching header, the upload fails with `missing required column`.

Mapped columns only are stored. All other columns in the file (including `premium_amount_written`, `premium_amount`, `city`, etc.) are ignored.

| Source column | Stored as |
| --- | --- |
| `firstname` | User `firstname` (search key; API `username`) |
| `userType` | User type |
| `dob` | User date of birth (required calendar date) |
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
| `policy_number` | Policy number (required; empty skips row) |
| `policy_start_date` | Policy start date (required calendar date) |
| `policy_end_date` | Policy end date (required calendar date) |

Row rules: empty `policy_number` or empty Username skips row without failing file. Missing mapped **header** (after case-insensitive match) fails upload. Empty or unreadable `dob` / `policy_start_date` / `policy_end_date` fails entire file with `invalid date value`.

Reference dataset: `data-sheet.csv` at project root (1,198 insertable policies on empty store).