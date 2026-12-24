# Trackline

Trackline helps volunteers and coordinators organize searches for missing people. Teams can mark locations on a map and share updates, messages, and photos. The shared map shows reports and searched areas. A coordinator reviews each request before a search becomes active.

## Features

- Submit a search request for coordinator approval.
- Browse active searches, join a team, and get notifications.
- Keep up to three unfinished searches open at a time.
- Use an OpenStreetMap map for each search, with pins, areas, and searched zones.
- Share a group chat, message the coordinator, and add comments or photos to map reports.
- Manage your profile and switch between searches.

## Project layout

Trackline is a single Next.js 15 app built with React 19 and TypeScript. The UI lives in `app/` and `components/`, the HTTP API in `app/api/`, and database code in `lib/local/`.

The app uses PostgreSQL when `DATABASE_URL` is set. For local development, it falls back to `.data/trackline.sqlite`. PostgreSQL is required in production. App accounts are stored in `public.users`, and sign-in uses an HTTP-only cookie. The map and chats refresh every four seconds.

## Run locally

You need Node.js 24.

```bash
npm ci
```

Copy `.env.example` to `.env.local` and add the values you need. In PowerShell:

```powershell
Copy-Item .env.example .env.local
npm.cmd run dev
```

If `.env.local` is already set up, keep it and run:

```bash
npm run dev
```

Open http://localhost:3000. Press Ctrl+C to stop the server. Python and a virtual environment are not needed.

## Supabase PostgreSQL

Set `DATABASE_URL` to the `postgresql://...` connection string from Supabase under **Connect**. On Render, use the Session pooler. The app does not need Supabase API keys for sign-in or its API.

If you have `supabase/trackline-public.sql` locally, run it in the Supabase SQL Editor to restore its tables and saved data. That file contains database data and is not tracked by Git. To create the schema without a personal data dump, run `supabase/cloud/001_trackline.sql` instead.

The `public` schema has eight tables: `users`, `sessions`, `searches`, `members`, `media`, `annotations`, `messages`, and `notifications`.

Run these database commands manually when needed:

```bash
npm run db:check
npm run db:init
npm run db:import
```

`db:check` checks the connection. `db:init` creates the schema and, if a password hash is set, the coordinator account. `db:import` copies local SQLite data to PostgreSQL. Starting the server does not run migrations.

Set the only coordinator with `TRACKLINE_COORDINATOR_EMAIL` and `TRACKLINE_COORDINATOR_NAME`. The default email is `poisk@gmail.com`. Set the initial password with `TRACKLINE_COORDINATOR_PASSWORD_HASH`. Existing account passwords and saved names are left as they are.

## Deploy to Render

The app runs as one Render Web Service. It serves both the UI and API. PostgreSQL runs on Supabase, which is used as the database, not as the app host.

Connect the GitHub repository to Render and create a Web Service from the repository root. Leave Root Directory empty. Use these settings:

- Runtime: Node.js 24
- Build Command: `npm ci && npm run build`
- Start Command: `npm run start -- --hostname 0.0.0.0 --port $PORT`

Set these environment variables in Render:

- `DATABASE_URL` - the Supabase PostgreSQL connection string. Use the Session pooler on Render.
- `TRACKLINE_COORDINATOR_PASSWORD_HASH` - optional initial coordinator password hash.
- `TRACKLINE_COORDINATOR_EMAIL` - the coordinator email. Defaults to `poisk@gmail.com`.
- `TRACKLINE_COORDINATOR_NAME` - the coordinator's initial name. Defaults to `Главный координатор`.
- `FRONTEND_ORIGIN` - the public Render URL, if it differs from the request origin.
- `DATABASE_SSL_CA` - set only if you need to replace the bundled Supabase certificate.

Set up the SQL schema and initial data in Supabase as described above. After deployment, the UI and API are available at the same Render URL.

## Checks

```bash
npm test
npm run build
```

`.env.local`, the local database, and SQL dumps with personal data are not committed to Git.
