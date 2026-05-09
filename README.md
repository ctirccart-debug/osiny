# Search Admin Platform

Internal Next.js dashboard with Prisma + SQLite, JWT auth, admin-managed users, and provider-backed normalized search.

## Local setup

1. Install dependencies:

```bash
npm install
```

2. Configure environment:

```bash
cp .env.example .env
```

3. Run migrations and generate Prisma client:

```bash
npm run prisma:migrate
npm run prisma:generate
```

4. Start local development:

```bash
npm run dev
```

Default bootstrap admin is created on first startup:
- loginId: `admin`
- password: `admin123`

## Required environment variables

- `DATABASE_URL`
- `JWT_SECRET`
- `PROVIDER_API_URL`
- `PROVIDER_API_KEY`

The app validates env values at startup (`src/lib/env.ts`).

## Build and quality checks

```bash
npm run lint
npm run build
```

## Deployment notes

- Use a strong `JWT_SECRET` in production (minimum 12 characters).
- Keep `.env` out of source control.
- Run Prisma migrations during deploy:

```bash
npx prisma migrate deploy
npx prisma generate
```

- Ensure outbound network access to `PROVIDER_API_URL`.

## Backup and recovery (SQLite)

Database file is configured by `DATABASE_URL` (local default `file:./dev.db`).

- Backup (app stopped recommended):

```bash
powershell -ExecutionPolicy Bypass -File scripts/backup-db.ps1
```

- Restore:

```bash
copy /Y backups\dev-YYYY-MM-DD.db dev.db
```

- After restore, run:

```bash
npx prisma generate
```

## Troubleshooting

- `Server misconfiguration`: check required env variables in `.env` against `.env.example`.
- `Provider unavailable`: verify `PROVIDER_API_URL`, `PROVIDER_API_KEY`, and outbound network access.
- Prisma errors after schema changes:

```bash
npx prisma migrate dev
npx prisma generate
```
