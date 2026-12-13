# Softwood: Employee Management System

Softwood is a responsive, full-stack employee management web application built with a static **HTML5 / CSS3 / Vanilla JavaScript** frontend and a **PHP 8+ / PDO** JSON API backend connected to **MySQL / TiDB Cloud**.

## Architecture

- **Frontend (`frontend/`)**: Static HTML, CSS, and Vanilla JS hosted on **Vercel**. All API requests use same-origin `/api/...` paths.
- **API Proxy (`frontend/vercel.json`)**: Vercel rewrites `/api/*` to the **Render** PHP backend so browser requests remain same-origin and PHP session cookies (`HttpOnly`, `SameSite=Lax`, `Secure` over HTTPS) work reliably without third-party cookie restrictions.
- **Backend (`backend/`)**: Procedural PHP 8.2+ JSON API with PDO prepared statements, PHP session authentication, CSRF protection, login rate limiting, and TLS support for TiDB Cloud.
- **Database (`backend/database/schema.sql`)**: MySQL-compatible `users` and `employees` tables.

## Folder Structure

```text
Softwood/
├── frontend/                  # Vercel deployment root
│   ├── index.html             # Home / Employee Dashboard
│   ├── login.html             # Sign in page
│   ├── register.html          # Registration page
│   ├── contact.html           # Contact placeholder page
│   ├── 404.html               # Custom 404 page
│   ├── vercel.json            # Same-origin /api/* rewrites
│   └── assets/
│       ├── css/               # Design tokens, themes, layout, components, responsive
│       ├── js/                # Config, API client, auth, employees CRUD, UI, validation
│       └── images/            # SVG logo and favicon
├── backend/                   # Render deployment root
│   ├── Dockerfile             # PHP 8.2 Apache container
│   ├── .dockerignore
│   ├── index.php              # API landing response
│   ├── api/                   # JSON HTTP endpoints
│   ├── config/                # App & PDO database configuration
│   ├── includes/              # Auth, CSRF, CORS, response, validation, session helpers
│   ├── database/schema.sql    # Database schema
│   ├── scripts/seed_admin.php # CLI-only admin seed script
│   ├── .env.example
│   └── .gitignore
├── .gitignore
├── README.md
└── docs/
    └── DEPLOYMENT.md
```

## Assignment Credentials

For academic submission testing, the seeded admin account uses:

- **Username:** `admin`
- **Password:** `1234`

> **Note:** These credentials are provided strictly for assignment evaluation. Change them before any real production use.

## Local Development Setup

1. **Create the database and tables:**
   Import `backend/database/schema.sql` into your local MySQL/MariaDB or TiDB instance:
   ```sql
   CREATE DATABASE IF NOT EXISTS softwood CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
   Then run `backend/database/schema.sql` against `softwood`.

2. **Configure backend environment:**
   Copy `backend/.env.example` to `backend/.env` and fill in your database credentials. (Do not commit `backend/.env`.)

3. **Seed the admin account (CLI-only):**
   ```bash
   php backend/scripts/seed_admin.php 1234
   ```
   The script uses `password_hash()`, inserts `admin` only if it does not already exist, and never overwrites an existing password.

4. **Run backend & same-origin frontend locally:**
   Start the PHP backend:
   ```bash
   php -S 127.0.0.1:8000 -t backend
   ```
   Serve `frontend/` on `http://127.0.0.1:3000` with `/api/*` proxied to `http://127.0.0.1:8000/api/*` (or use Vercel CLI `vercel dev` inside `frontend/`).

## API Endpoints

| Endpoint | Method | Auth | CSRF | Purpose |
| --- | --- | --- | --- | --- |
| `/api/health.php` | `GET` | No | No | API & database health check |
| `/api/session.php` | `GET` | No | No | Current session state & CSRF token |
| `/api/register.php` | `POST` | No | Yes | Register a new user account |
| `/api/login.php` | `POST` | No | Yes | Authenticate user & regenerate session ID |
| `/api/logout.php` | `POST` | No | Yes | Invalidate session & clear cookie |
| `/api/employees.php` | `GET` | Yes | No | List, search, filter employees & stats |
| `/api/employees.php` | `POST` | Yes | Yes | Create a new employee record |
| `/api/employee_update.php` | `PATCH` | Yes | Yes | Update an existing employee record |
| `/api/employee_delete.php` | `DELETE` | Yes | Yes | Delete an employee record |

## Security Highlights

- Passwords hashed with `password_hash()` and verified with `password_verify()`.
- Session ID regenerated on login (`session_regenerate_id(true)`).
- Session cookies configured with `HttpOnly`, `SameSite=Lax`, `Path=/`, and `Secure` over HTTPS.
- Server-side idle session expiration (`SESSION_LIFETIME`, default 3600s).
- Synchronizer CSRF token (`X-CSRF-Token`) required on all state-changing requests.
- Login rate limiting (5 failed attempts per 5 minutes per IP + username).
- PDO prepared statements with emulated prepares disabled.
- All user-supplied strings rendered in the DOM via `textContent` to prevent XSS.
