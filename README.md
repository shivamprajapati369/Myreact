# Meridian ERM — Backend API (Node.js + Express + MySQL)

Authentication and MySQL database service for **Meridian ERM**.

## Prerequisites
- Node.js 18+
- MySQL 8.0+ (or MariaDB 10.6+) running locally or remotely

## Setup Instructions

1. Install backend dependencies:
   ```bash
   cd server
   npm install
   ```

2. Create your environment file from the example:
   ```bash
   copy .env.example .env
   ```
   Update `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, and generate a strong `JWT_SECRET`.

3. Initialize the MySQL database, tables, and initial admin user:
   ```bash
   npm run db:init
   ```
   Default seeded account (configurable via `.env`):
   - Email: `admin@meridiancorp.com`
   - Password: value of `SEED_ADMIN_PASSWORD` in `.env`

4. Start the API server:
   ```bash
   npm run dev
   ```
   The API runs on `http://localhost:5000`. The React frontend's Vite dev server proxies `/api/*` requests directly to port `5000`.

## Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Verifies API and MySQL connectivity |
| `POST` | `/api/auth/register` | Public | Creates a new user account in MySQL and returns JWT |
| `POST` | `/api/auth/login` | Public | Authenticates user against MySQL and returns JWT |
| `GET` | `/api/auth/me` | Protected | Returns the currently authenticated user |
| `PUT` | `/api/auth/profile` | Protected | Updates current user profile details |
| `POST` | `/api/auth/change-password` | Protected | Changes password after verifying current password |
