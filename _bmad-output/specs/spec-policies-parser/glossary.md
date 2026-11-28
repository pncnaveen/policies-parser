# Glossary — Policies Parser

| Term | Definition |
| --- | --- |
| Support Specialist | The person who calls the API; the only actor in v1. |
| Server | The running Policies Parser process. |
| Policy File | One CSV, TSV, or XLSX upload with one row per Policy; extension decides type. |
| Username | User's first name from column `firstname`; search key and aggregation grouping. Stored in Mongo as **`firstname`**; API uses query `username` and JSON **`username`**. |
| User | One person by Username; profile fields plus Agent and Account from the creating row. |
| Agent | Named agent on a Policy File row; identity is agent name. |
| Account | Named account on a row; identity is account name. |
| Policy Category | Line of business; identity is category name. |
| Policy Carrier | Company on a row; identity is company name. |
| Policy | One insurance policy; identity is policy number; belongs to User, Category, and Carrier. |
| Message | Text submitted for later storage; when due, stored in **Messages** with `insertedAt` and unique `eventId`. |
| Event | Scheduled store request in **Events** with message, Schedule Time, status `pending` \| `processing` \| `saved`. |
| Schedule Time | UTC date and time at minute resolution (`HH:mm`); delivery due when that minute begins; Messages row within 2 minutes after. |
| CPU Utilization | Instantaneous sample of Server process CPU every 60 seconds. |