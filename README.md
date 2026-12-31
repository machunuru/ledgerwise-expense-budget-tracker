# Ledgerwise — Expense & Budget Analytics

An original local-first expense management dashboard for practicing full-stack development: React, Express, Node.js and SQL. Record transactions in INR and compare monthly spending against category budgets.

## Features

- Add, edit and delete expenses, with category, payment method, date and optional notes.
- Navigate reporting months; filter expenses by category and search text.
- View monthly expenditure, previous-month comparison, total budgets, remaining budget and transaction count.
- Weekly spending chart and per-category budget progress; flag over-budget categories and unbudgeted spending.
- Set, update or remove category budgets for any month.
- Export filtered transactions to CSV with escaping and spreadsheet-formula mitigation.
- Persistent SQLite storage; no external account or API keys needed.

## Run locally

Requires Node.js 24 or later (`node:sqlite`) and npm.

```bash
npm ci
npm run build
npm test
npm start
```

Open <http://127.0.0.1:8080>. The initial database contains twelve **fictional** expense records and example budgets for the current month. Demo data is seeded once. For an empty database:

```bash
DEMO_DATA=false DB_PATH=./my-expenses.sqlite npm start
```

For development, run `npm run server` and `npm run dev` in separate terminals and open the Vite URL. The Vite proxy forwards API requests to port 8080. Set `PORT` and adjust the dev proxy if a different API port is needed.

## Data model and architecture

```text
React components (App.jsx, components.jsx)
    ↓ fetch (api.js)
Express REST API (server.mjs)
    ↓ validation (domain.mjs)
SQLite store (store.mjs)
    ├── expenses: title, amount in paise, category, date, method, notes
    ├── budgets: month + category primary key, amount in paise
    └── settings: seed marker
```

Amounts are validated decimal **strings** at the API boundary and stored as integer paise. Reporting sums integer values rather than binary floating-point rupees. SQL queries use bound parameters; a date index supports month/category reporting. Weeks group days 1–7, 8–14, 15–21, 22–28, and 29–31. Remaining overall budget equals total category limits minus all spending, including unbudgeted categories. A category without a budget is not considered over-budget; its actual spending is reported separately.

## REST API

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/expenses?month=YYYY-MM&category=all&q=... | List filtered expenses |
| POST | /api/expenses | Create expense |
| GET | /api/expenses/:id | Read expense |
| PUT | /api/expenses/:id | Update expense |
| DELETE | /api/expenses/:id | Delete expense |
| GET | /api/summary?month=YYYY-MM | Monthly metrics, weekly trend and category totals |
| PUT | /api/budgets/:month | Set category budget (amount "0" removes it) |
| GET | /api/export.csv?month=YYYY-MM&category=all&q=... | Export matching expenses |

Example:

```bash
curl -X POST http://127.0.0.1:8080/api/expenses \
  -H 'Content-Type: application/json' \
  -d '{"title":"Weekly groceries","amount":"125.05","date":"2026-12-31","category":"Food & groceries","method":"UPI","notes":""}'
```

API responses expose expense amounts in integer paise (12505 for ₹125.05). Budget inputs use the same decimal rupee strings. Invalid inputs return HTTP 400; missing records return 404.

## Verification

- 16 automated tests passed after a production build, including exact monetary arithmetic, input validation, SQL search/filter behavior, CRUD, budget updates, aggregation, disk persistence, CSV escaping, HTTP endpoints and serving compiled assets.
- Vite production build passed.
- npm's offline lockfile install dry run succeeded; the build and tests used already-installed matching dependencies. Fresh package downloads were unavailable, so a full clean install is not verified.
- Optional Playwright workflow (`browser-check.py`) could not run here because the Chromium executable was missing. To run on a local machine, install Python Playwright and its Chromium browser (`pip install playwright && python -m playwright install chromium`), start an empty throwaway server (`DEMO_DATA=false DB_PATH=:memory: npm start`), then run `python browser-check.py`. Do not run the smoke test on a real expense database.

See the included build and test logs for actual results.

## Scope and limitations

Single-user, localhost-only educational application. No authentication, bank connectivity, cloud sync, live deployment, or financial recommendations. Keep real personal transaction data in your private local database and do not commit it. AI-assisted portfolio project; review and extend the implementation to learn the concepts.
