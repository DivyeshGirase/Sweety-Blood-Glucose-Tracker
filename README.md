# Sweety – Blood Glucose Tracker

A clean, well-structured, beginner-friendly full-stack web application for tracking daily blood glucose readings and viewing daily, month-to-date, and monthly summary reports.

Built with **React + Vite + Tailwind CSS**, **Node.js + Express.js**, and **PostgreSQL (`pg`)**.

**Demo video** · [Watch on Google Drive](https://drive.google.com/file/d/1ljyw29guk6yzv1mt1ATQ5kt2SZb9G2DB/view?usp=drivesdk) · [Download the 2-minute demo from GitHub](https://github.com/DivyeshGirase/Sweety-Blood-Glucose-Tracker/raw/refs/heads/main/docs/sweety-demo.webm)

---

## Screenshots

![Dashboard with today's glucose readings and summary](docs/screenshots/dashboard.png)

[Add a reading](docs/screenshots/add.png) · [Reading history](docs/screenshots/history.png) · [Daily report](docs/screenshots/daily.png) · [Month-to-date report](docs/screenshots/month-to-date.png) · [Previous month](docs/screenshots/previous-month.png)

## Features

- **Secure Authentication**
  - Registration with full name, email, password, and confirm password validation.
  - Password hashing with `bcrypt` and authentication with JWT (`Bearer` tokens).
  - Protected backend endpoints and protected frontend routes.
  - Strict per-user data isolation — users can only access their own readings and reports.
- **Glucose Reading Management (Full CRUD)**
  - Add, view, edit, and delete glucose readings (`mg/dL`).
  - Four daily slots: `morning`, `after_breakfast`, `after_lunch`, and `after_dinner`.
  - Filter readings by date and time slot.
  - Toggle between **Grouped by Day** view and **Table** view.
  - Confirmation dialog before deleting a reading.
- **Strict Validation & Data Integrity**
  - Frontend AND backend validation with consistent error messages.
  - PostgreSQL `UNIQUE (user_id, reading_date, time_slot)` constraint.
  - PostgreSQL transaction + `pg_advisory_xact_lock` to serialize concurrent writes and enforce both one-reading-per-slot and the maximum 4 readings per day.
  - Whole-number range check (`40`–`600 mg/dL`) and no future dates allowed.
  - Parameterized SQL queries across all services to prevent SQL injection.
- **Reports & Statistics**
  - **Daily Report** — Readings and statistics for a selected date.
  - **Month-to-Date Report** — 1st of the selected month through the selected date (inclusive).
  - **Previous Monthly Report** — Entire previous calendar month (handles month/year rollovers and leap years).
  - Highest, lowest, average (rounded to 1 decimal place), and total readings computed using PostgreSQL aggregate SQL (`MAX`, `MIN`, `ROUND(AVG(...), 1)`, `COUNT`).
  - Interactive **Recharts** trend line charts and graceful empty states.
- **Clean Healthcare SaaS UI**
  - Soft white backgrounds with light pink and lavender accents.
  - Responsive layout across mobile, tablet, and desktop.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite, JavaScript (ES6+), Tailwind CSS, Axios, React Router DOM, Recharts, Lucide React |
| **Backend** | Node.js, Express.js, PostgreSQL, `pg` (node-postgres), `bcrypt`, `jsonwebtoken`, `dotenv`, `express-validator`, `helmet`, `cors` |
| **Testing** | Jest, Supertest |

---

## Project Structure

```text
sweety/
├── client/
│   ├── src/
│   │   ├── components/       # AlertBanner, ConfirmDialog, EmptyState, GlucoseBadge, LoadingSpinner, ProtectedRoute, ReadingModal, StatCard
│   │   ├── context/          # AuthContext
│   │   ├── hooks/            # useAuth
│   │   ├── layouts/          # AppLayout, AuthLayout
│   │   ├── pages/            # LoginPage, RegisterPage, DashboardPage, ReadingsPage, ReportsPage
│   │   ├── services/         # api, authService, readingService, reportService
│   │   ├── utils/            # constants, dateUtils, validation
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── package.json
│
├── server/
│   ├── config/               # db.js, env.js, schema.sql
│   ├── controllers/          # authController, readingController, reportController
│   ├── middleware/           # auth, errorHandler, validate
│   ├── routes/               # authRoutes, readingRoutes, reportRoutes
│   ├── scripts/              # initDb.js, seed.js
│   ├── services/             # authService, readingService, reportService
│   ├── tests/                # setup.js, validation.test.js, auth.test.js, readings.test.js, reports.test.js
│   ├── utils/                # AppError, constants, dateUtils, response
│   ├── validators/           # authValidator, readingValidator, reportValidator
│   ├── app.js
│   ├── server.js
│   └── package.json
│
├── .env.example
├── .gitignore
└── README.md
```

---

## Prerequisites

- **Node.js** v18+ (tested with v24)
- **npm** v9+
- **PostgreSQL** v12+ (running locally or hosted)

---

## PostgreSQL Database Setup

Open `psql` (or pgAdmin) and create the development and isolated test databases:

```sql
CREATE DATABASE sweety_db;
CREATE DATABASE sweety_test_db;
```

The schema is automatically created by running `npm run db:init` inside `server/` (it executes `server/config/schema.sql`).

### Database Tables

- **`users`**: `id`, `name`, `email` (`UNIQUE` + case-insensitive index), `password` (bcrypt hash), `created_at`, `updated_at`
- **`readings`**: `id`, `user_id` (`REFERENCES users(id) ON DELETE CASCADE`), `reading_date` (`DATE`), `time_slot` (`CHECK` in allowed slots), `glucose_value` (`INTEGER CHECK BETWEEN 40 AND 600`), `created_at`, `updated_at`
- Constraint: `UNIQUE (user_id, reading_date, time_slot)`
- Index: `idx_readings_user_date ON readings (user_id, reading_date DESC)`

---

## Environment Configuration

From the project root, copy the server settings and optionally override the frontend API URL.

```bash
cp .env.example server/.env
cp client/.env.example client/.env  # optional
```

In `server/.env`, set `DATABASE_URL` to the application database and `TEST_DATABASE_URL` to a separate, disposable test database. The tests clear users and readings. Replace the example credentials in both URLs and percent-encode special characters in the password.

Generate a private value for `JWT_SECRET` and paste it into `server/.env`.

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Vite proxies `/api` to port 5000 by default. Set `VITE_API_URL` in `client/.env` only if you need a different API address.

## Troubleshooting

- **Connection refused** — Check that PostgreSQL is running and verify the host, port and password in both URLs in `server/.env`.
- **Database does not exist** — Run `CREATE DATABASE sweety_db;` or `CREATE DATABASE sweety_test_db;` in psql for the missing database.
- **Port in use** — Stop the process using the port or change `PORT` and update `VITE_API_URL` to match. If Vite changes ports, update `CLIENT_URL` too.

---

## Installation & Running

### 1. Install Dependencies

```bash
cd server
npm install

cd ../client
npm install
```

### 2. Initialize & Seed Database

```bash
cd server
npm run db:init
npm run db:seed
```

### 3. Run the Backend

```bash
cd server
npm run dev
# Server listens on http://localhost:5000
```

### 4. Run the Frontend

```bash
cd client
npm run dev
# Vite app opens at http://localhost:5173 (proxies /api to http://localhost:5000)
```

---

## Demo Login Credentials

Created automatically by `npm run db:seed` (safe to re-run):

- **Name:** Alex Morgan
- **Email:** `demo@sweety.app`
- **Password:** `Password123!`

The seed script inserts sample readings across recent days and the previous calendar month so every report view works immediately.

---

## Running Tests

Make sure `sweety_test_db` exists and `TEST_DATABASE_URL` is configured in `server/.env`.

```bash
cd server
npm test
```

Run only unit tests (no PostgreSQL required):

```bash
cd server
npx jest tests/validation.test.js
```

Test safety guardrail: `server/tests/setup.js` verifies the active database name contains `"test"` before running any `TRUNCATE`.

---

## API Endpoint Documentation

All responses follow a consistent JSON envelope:

```json
{
  "success": true,
  "message": "Reading added successfully.",
  "data": {}
}
```

```json
{
  "success": false,
  "message": "Value must be between 40 and 600 mg/dl."
}
```

### Health

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server health status |

### Authentication

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new user (`name`, `email`, `password`) |
| `POST` | `/api/auth/login` | Public | Login (`email`, `password`) and receive JWT |
| `GET` | `/api/auth/me` | Bearer JWT | Fetch current authenticated user profile |

### Readings

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/readings` | Bearer JWT | Create reading (`reading_date`, `time_slot`, `glucose_value`) |
| `GET` | `/api/readings` | Bearer JWT | List user's readings (supports `?date=`, `?startDate=`, `?endDate=`, `?time_slot=`) |
| `GET` | `/api/readings/:id` | Bearer JWT | Get a single reading belonging to the user |
| `PUT` | `/api/readings/:id` | Bearer JWT | Update an existing reading belonging to the user |
| `DELETE` | `/api/readings/:id` | Bearer JWT | Delete an existing reading belonging to the user |

For pagination, use `GET /api/readings?page=1&limit=20`. Providing either parameter enables pagination. The defaults are page 1 and 20 readings per page, with a maximum limit of 100. The response includes `page`, `limit`, and the total number of matching readings before pagination. Omitting both parameters returns all matching readings.

### Reports

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/reports/daily?date=YYYY-MM-DD` | Bearer JWT | Daily summary & individual readings |
| `GET` | `/api/reports/month-to-date?date=YYYY-MM-DD` | Bearer JWT | Inclusive 1st of month through selected date |
| `GET` | `/api/reports/monthly?date=YYYY-MM-DD` | Bearer JWT | Entire previous calendar month |

---

## Notes

Pagination is available only through the readings API. The UI loads all matching readings and uses Recharts for report charts.

### Assumptions & Design Decisions

When creating or editing a reading, the browser sends its local date as `client_today` (YYYY-MM-DD). The API rejects malformed dates and dates more than one calendar day from UTC today. If omitted, the server's local date determines whether the reading is in the future.

1. **Raw `DATE` parsing in `pg`:** PostgreSQL `DATE` (`OID 1082`) columns are parsed as `'YYYY-MM-DD'` strings in `server/config/db.js` to avoid timezone shifts when serializing JavaScript `Date` objects to JSON.
2. **Race-condition safety:** In addition to the `UNIQUE (user_id, reading_date, time_slot)` constraint, `readingService.js` wraps creates and updates in a PostgreSQL transaction with `pg_advisory_xact_lock` keyed on `user_id:reading_date` so simultaneous requests on the same day are strictly serialized.
3. **Whole-number glucose validation:** Decimals like `120.5` or `"120.0"`, non-numeric strings, and out-of-range integers are rejected with `"Value must be between 40 and 600 mg/dl."`.
4. **Ownership isolation:** Reading queries always include `user_id = $2`. Accessing another user's reading ID returns `404 Not Found` to avoid leaking whether an ID exists.
5. **Status badges:** UI status pills (`Low` < 70, `In Range` 70–140, `Elevated` 141–180, `High` > 180 mg/dL) are general wellness indicators only and not medical advice.
6. **Token storage:** JWT is stored in `localStorage` for simplicity in this beginner-friendly SPA; switching to `HttpOnly` `SameSite` cookies is listed under future improvements.

---

### Future Improvements

- Migrate JWT storage to `HttpOnly`, `Secure`, `SameSite` cookies with CSRF protection.
- Add optional notes/meal tags and medication logs per reading.
- Export monthly reports to PDF and CSV for doctor visits.
- Configurable target glucose ranges per user profile.
- Frontend React Testing Library component tests and GitHub Actions CI pipeline.
