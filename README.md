# 📚 BookNest — Online Library Management System

Full-stack library management system:

| Layer    | Tech |
|----------|------|
| Frontend | React 19 + Vite, Tailwind CSS v4, React Router, Recharts, lucide-react |
| Backend  | Node.js + Express 5 REST API |
| Database | Supabase (PostgreSQL + Auth + Row Level Security) |

## Features / pages

1. **Home** — hero search, live stats, categories, featured books
2. **Registration** — new student accounts (student ID, department, phone)
3. **Login** — one login for students and admins, role-based redirect
4. **Student Dashboard** — profile, loans, pending requests, fines, activity
5. **View Books** — search, category filter, availability, grid/list, pagination
6. **Book Categories** — Science, Technology, Fiction, etc. with counts
7. **Book Issue** — students request books; admins approve/reject or issue directly at the counter
8. **Book Return** — due dates, days left/overdue, return with automatic fine calculation
9. **Admin Dashboard** — totals, issued-vs-returned chart, category chart, popular books, recent activity
10. **Fine Details** — overdue books and fine records, receipt view; admin marks fines paid
11. **About & Contact** — mission, contact form (saved to DB), FAQs

Admin extras: **Manage Books** (CRUD), **Students** (search, promote/demote, delete), **Messages** (contact inbox), **Profile**.

### Library rules (configurable in `server/.env`)
- Loan period `LOAN_DAYS=14`
- Late fine `FINE_PER_DAY=10` (₹ per day)
- Max active books/requests per student `MAX_ACTIVE_LOANS=3`

Stock changes (issue/return) run inside Postgres functions with row locks, so two librarians can't hand out the same last copy.

---

## Setup

### 1. Supabase
1. Create a project at <https://supabase.com>.
2. Open **SQL Editor → New query**, paste [`supabase/schema.sql`](supabase/schema.sql) and **Run**.
3. Do the same with [`supabase/seed.sql`](supabase/seed.sql) (10 categories, 27 sample books).
   > If you ran an older copy of `schema.sql` and see **"permission denied for table …"**, run [`supabase/grants.sql`](supabase/grants.sql) once.
4. In **Project Settings → API**, copy the **Project URL**, the **anon public** key and the **service_role** key.

### 2. Backend
```powershell
cd server
copy .env.example .env    # then fill in SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY
npm install
npm run dev               # http://localhost:5000
```

### 3. Frontend
```powershell
cd client
copy .env.example .env    # then fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm install
npm run dev               # http://localhost:5173
```

### 4. Create your admin
Register a normal account in the app, then run in the Supabase SQL editor:
```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```
Log out and back in; you'll land on the Admin Dashboard. Further admins can be promoted from **Students**.

> ⚠️ The `service_role` key bypasses all security. It belongs **only** in `server/.env`, never in the client.

---

## API overview (`/api`)

| Method | Route | Access |
|---|---|---|
| POST | `/auth/register` | public |
| GET/PUT | `/auth/me` | signed in |
| GET | `/books`, `/books/:id` | public |
| POST/PUT/DELETE | `/books[/:id]` | admin |
| GET | `/categories` | public |
| POST/PUT/DELETE | `/categories[/:id]` | admin |
| GET | `/issues` | own (student) / all (admin) |
| GET | `/issues/fines`, `/issues/settings` | signed in |
| POST | `/issues` (request a book) | signed in |
| POST | `/issues/direct` (issue at counter) | admin |
| PATCH | `/issues/:id/approve` · `/reject` · `/pay-fine` | admin |
| PATCH | `/issues/:id/cancel` · `/return` | owner or admin |
| GET/PATCH/DELETE | `/users`, `/users/:id/role`, `/users/:id` | admin |
| GET | `/stats/public` · `/stats/admin` | public · admin |
| POST · GET/DELETE | `/contact` | public · admin |

The client sends the Supabase access token as `Authorization: Bearer <jwt>`; the server verifies it and loads the user's role from `profiles`.

## Project structure
```
supabase/   schema.sql (tables, functions, RLS) · seed.sql
server/     src/index.js · routes/ · middleware/auth.js · utils/
client/     src/pages/ · pages/admin/ · components/ · layouts/ · context/AuthContext.jsx · lib/
```

## Production
- `cd client && npm run build` → deploy `client/dist` (Vercel/Netlify). Set `VITE_API_URL` to the API's URL and add an SPA rewrite to `index.html`.
- Deploy `server` (Render/Railway/Fly) with the same env vars; set `CLIENT_URL` to the frontend's origin.
