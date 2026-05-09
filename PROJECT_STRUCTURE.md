# Project Structure — osiny

## 1. PROJECT OVERVIEW

**Purpose:** Internal admin panel for provider-backed search/lookup (mobile numbers, Aadhaar). Users authenticate via email+password, optionally with OTP (2FA), then run searches that consume credits or time-based subscriptions.

**Tech Stack:**
- **Framework:** Next.js 16.2.5 (App Router, webpack dev server)
- **Language:** TypeScript (strict mode, ES2017 target)
- **UI:** Tailwind CSS v4, shadcn/ui (base-nova style, `@base-ui/react` primitives), framer-motion, lucide-react, sonner (toasts)
- **Database:** SQLite via Prisma 6.9.0 ORM
- **Auth:** JWT (HS256) via `jose`, bcryptjs password hashing, httpOnly cookies
- **Email:** Nodemailer (SMTP)
- **Validation:** Zod

**Auth System:** Email-first login with optional OTP step. JWT tokens (24h expiry, `session_token` cookie). Proxy middleware guards all protected routes.

**Deployment Target:** Vercel (Node.js runtime), SQLite file-based DB.

---

## 2. FOLDER STRUCTURE

```
osiny/
├── prisma/                  # Database schema & migrations
│   ├── schema.prisma        # 4 models: User, SearchLog, Settings, MappingPreset
│   └── migrations/          # 5 migration files (init → telegram linking)
├── scripts/                 # Utility scripts
│   ├── sync-loginids.ts     # Sync loginId ← email for all users
│   └── backup-db.ps1        # PowerShell DB backup
├── public/                  # Static SVGs (file, globe, next, vercel, window)
├── src/
│   ├── app/                 # Next.js App Router
│   │   ├── globals.css      # Tailwind v4 + dark green theme
│   │   ├── layout.tsx       # Root layout (env check, DB bootstrap, fonts, matrix bg)
│   │   ├── page.tsx         # `/` redirects to /dashboard
│   │   ├── signin/          # Sign-in page (login/OTP/forgot-password)
│   │   ├── (protected)/     # Route group — requires auth
│   │   │   ├── layout.tsx   # requireUser() + AppShell wrapper
│   │   │   ├── dashboard/   # `/dashboard` — user stats overview
│   │   │   ├── search/      # `/search` — main search interface
│   │   │   ├── account/     # `/account` — email, password, 2FA management
│   │   │   └── admin/       # Admin-only pages
│   │   │       ├── page.tsx           # Admin dashboard stats
│   │   │       ├── users/             # User CRUD table
│   │   │       ├── logs/              # Search log viewer
│   │   │       ├── settings/          # Global system settings
│   │   │       └── mappings/          # Field mapping manager
│   │   └── api/             # API route handlers
│   │       ├── auth/        # login, verify-otp, logout, forgot-password
│   │       ├── search/      # POST /api/search, GET /api/search/history
│   │       ├── account/     # status, password, two-step, change-email, change-password
│   │       ├── admin/       # users CRUD, mappings, settings, detect
│   │       └── test-mail/   # Debug email sender
│   ├── components/          # React components
│   │   ├── app-shell.tsx           # Main layout with sidebar + topbar
│   │   ├── floating-sidebar.tsx    # Alternative sidebar
│   │   ├── matrix-rain.tsx         # Canvas-based digital rain
│   │   ├── matrix-background.tsx   # CSS-only matrix bg
│   │   ├── admin-users-client.tsx  # Full user management table
│   │   ├── admin-logs-client.tsx   # Search log viewer
│   │   ├── settings-form.tsx       # Global settings editor
│   │   ├── tactical-badge.tsx      # Color-coded badge
│   │   ├── tactical-card.tsx       # Styled card wrapper
│   │   ├── neon-button.tsx         # Green glow button
│   │   └── ui/                     # shadcn/ui components (14 files)
│   ├── hooks/
│   │   └── use-cooldown.ts  # Countdown timer hook
│   ├── lib/                 # Core utilities & business logic (15 files)
│   │   ├── auth.ts          # Session, password, cookie helpers
│   │   ├── token.ts         # JWT sign/verify (jose, HS256)
│   │   ├── prisma.ts        # Singleton PrismaClient
│   │   ├── env.ts           # Env var validation (Zod)
│   │   ├── mail.ts          # Nodemailer transport
│   │   ├── api-response.ts  # Standardized JSON responses
│   │   ├── zod-schemas.ts   # Validation schemas
│   │   ├── bootstrap.ts     # First-run admin+settings creation
│   │   ├── rate-limit.ts    # In-memory rate limiter
│   │   ├── mask-email.ts    # Email masking for display
│   │   ├── plan-display.ts  # Human-readable plan status text
│   │   ├── db-safety.ts     # Prisma error handling
│   │   ├── client-api.ts    # Client-side fetch wrapper
│   │   ├── utils.ts         # cn() className merger
│   │   ├── default-mappings.ts  # Default field mappings
│   │   └── pick-field.ts    # Safe field extraction from records
│   ├── services/            # Business logic services
│   │   ├── search.service.ts     # Search orchestration, rate limiting, cooldown
│   │   ├── provider.service.ts   # External API calls (3 retries, 12s timeout)
│   │   └── normalize.service.ts  # Response normalization (mobile/ration)
│   ├── types/
│   │   └── search.ts        # NormalizedSearchResponse type definitions
│   ├── generated/           # Auto-generated Prisma types
│   └── proxy.ts             # Auth middleware/guard
├── next.config.ts           # Dev origin allowlist
├── tsconfig.json            # Strict TS, @/ → ./src/*
├── tailwind.config.js       # Tailwind configuration
├── package.json             # Scripts & dependencies
└── .env.example             # Required env vars template
```

---

## 3. AUTH SYSTEM

### Sign-in Flow

1. User enters email + password on `/signin`
2. Frontend POSTs `{ loginId, password }` to `/api/auth/login`
3. Backend validates via `loginSchema` (email format + password 6-72 chars)
4. Looks up user by `loginId` (which = email for modern users, legacy for old)
5. Verifies password via `bcrypt.compare`
6. If user is `ADMIN` or has `twoStepEnabled`, and has an email → generates 6-digit OTP, stores in `emailOtp`, sends email via `sendMail()`, returns `{ requiresOtp: true, userId }`
7. Otherwise → issues JWT via `signAuthToken()`, sets `session_token` cookie, returns `{ loggedIn: true }`

### OTP Verification (Admin / 2FA)

- Frontend shows 6-digit OTP input on `/signin`
- POSTs `{ userId, otp }` to `/api/auth/verify-otp`
- Validates OTP match + expiry (2 minutes)
- Issues JWT via `signAuthToken()` with claims: `{ userId, loginId, role }`
- Sets `session_token` cookie (`httpOnly`, `sameSite: "lax"`, `secure: false` for LAN)

### JWT / Session

- **Library:** `jose` (HS256)
- **Signing:** `signAuthToken(payload)` — sets issuer `"osiny-app"`, audience `"osiny-users"`, 24h expiry
- **Verification:** `verifyAuthToken(token)` — validates issuer, audience, algorithm, returns `AuthToken | null`
- **Cookie name:** `session_token`
- **Cookie path:** `/`
- **Middleware:** `src/proxy.ts` guards `/dashboard`, `/search`, `/account`, `/admin` — verifies JWT cookie, redirects to `/signin` if invalid

### loginId Compatibility Layer

- `loginId` was originally a username (e.g., `"admin"`, `"testuser"`)
- Now auto-synced to email: `loginId = email.toLowerCase()`
- `loginSchema` validates with `.email()` (accepts `@`, `.`)
- Old users migrated via `scripts/sync-loginids.ts`
- Users without email (legacy) keep original `loginId` — cannot log in via email
- JWT still includes `loginId` field (not renamed)

### OTP Flows

| Flow | Route | Fields Used | Expiry | Max Attempts |
|---|---|---|---|---|
| Login 2FA | `/api/auth/verify-otp` | `emailOtp` | 2 min | Unlimited |
| Forgot Password | `/api/auth/forgot-password/verify` | `emailOtp` | 5 min | N/A (rate-limited send) |
| Change Password | `/api/account/change-password/verify` | `emailOtp`, `pendingPasswordHash` | 2 min | 5 |
| Change Email | `/api/account/change-email/verify` | `emailOtp`, `pendingEmail` | 2 min | 5 |

### Forgot-Password Flow

1. User clicks "FORGOT PASSWORD?" on sign-in page
2. Enters email → POST `/api/auth/forgot-password` with `{ loginId }`
3. Backend: lookup by `loginId`, rate-limit (3 sends / 15 min), generate OTP, store in `emailOtp` + `emailOtpExpiresAt`, send email
4. Returns `{ sent: true, maskedEmail, userId }` (always `sent: true` — no user enumeration)
5. User enters OTP → POST `/api/auth/forgot-password/verify` with `{ userId, otp }`
6. On success: issue JWT + set session cookie (same as login) → redirect to `/search`
7. No new password set — this is a passwordless login via email OTP

### Password Change Flow (with OTP)

1. User on Account page enters current password + new password + confirm
2. POST `/api/account/change-password/request` with `{ currentPassword, newPassword, confirmPassword }`
3. Backend: verify current password, validate new password (≥6 chars, match confirm), hash new password, store in `pendingPasswordHash`, generate OTP, send email
4. Returns `{ sent: true }`
5. User enters OTP → POST `/api/account/change-password/verify` with `{ otp }`
6. On success: promote `pendingPasswordHash` → `passwordHash`, clear temp fields
7. Session stays alive — no logout, no new JWT

### Email Change Flow (with OTP)

1. User on Account page enters new email
2. POST `/api/account/change-email/request` with `{ email }`
3. Backend: validate email, check uniqueness via `findFirst`, store `pendingEmail`, generate OTP, send OTP to **new** email
4. Returns `{ sent: true, maskedEmail }`
5. User enters OTP → POST `/api/account/change-email/verify` with `{ otp }`
6. On success: promote `pendingEmail` → `email`, **also set `loginId = newEmail`**, clear temp fields

### Two-Step Verification (2FA)

- Toggle on Account page → POST `/api/account/two-step` `{ enabled }`
- When enabled: user must enter OTP on every login (in addition to password)
- Stored as `twoStepEnabled: Boolean` on User model
- Also auto-enabled for all `ADMIN` users (regardless of toggle)

---

## 4. DATABASE / PRISMA

### User Model Fields

| Field | Type | Purpose | Critical? |
|---|---|---|---|
| `id` | String (cuid) | Primary key | Yes |
| `loginId` | String @unique | Login identifier (= email for modern users) | Yes |
| `passwordHash` | String | bcrypt hash | Yes |
| `role` | Role enum | ADMIN or USER | Yes |
| `email` | String? | Email for OTP, identity | Yes |
| `status` | UserStatus enum | ACTIVE or DISABLED | Yes |

### Subscription Fields

| Field | Type | Used For |
|---|---|---|
| `subscriptionType` | SubscriptionType enum | CREDIT / MONTHLY / CUSTOM_DAYS / LIFETIME |
| `creditsRemaining` | Int | Remaining searches (CREDIT type) |
| `subscriptionStartsAt` | DateTime? | Subscription start |
| `subscriptionEndsAt` | DateTime? | Subscription expiry |
| `subscriptionDays` | Int? | Days for CUSTOM_DAYS |
| `monthlyPlanMonths` | Int? | Months for MONTHLY |

### OTP Fields

| Field | Type | Purpose |
|---|---|---|
| `emailOtp` | String? | Current 6-digit OTP |
| `emailOtpExpiresAt` | DateTime? | OTP expiry |
| `emailOtpAttempts` | Int | Failed OTP attempts counter |

### Temporary / Pending Fields

| Field | Type | Purpose |
|---|---|---|
| `pendingPasswordHash` | String? | New password hash awaiting OTP verification |
| `pendingEmail` | String? | New email awaiting OTP verification |

### Legacy Fields (Telegram — Dead Code)

| Field | Status |
|---|---|
| `telegramId` | Dead — old Telegram linking |
| `telegramUsername` | Dead |
| `telegramVerified` | Dead |
| `telegramLinkCode` | Dead |
| `telegramLinkedAt` | Dead |
| `telegramPendingCode` | Dead |
| `telegramPendingAttempts` | Dead |
| `telegramOtp` | Dead |
| `telegramOtpExpiresAt` | Dead |

### Enums

```
SubscriptionType: CREDIT | MONTHLY | CUSTOM_DAYS | LIFETIME
Role:             ADMIN | USER
UserStatus:       ACTIVE | DISABLED
QueryType:        MOBILE | RATION | UNKNOWN
```

---

## 5. ADMIN SYSTEM

### Admin Routes

| Route | Method | Purpose |
|---|---|---|
| `/api/admin/users` | POST | Create user (email, password, role) |
| `/api/admin/users/[id]` | POST | Update user (subscription, credits, dates, email, status, 2FA, password) |
| `/api/admin/mappings` | GET/POST | Load/save field mapping presets |
| `/api/admin/mappings/detect` | POST | Probe provider API to detect available field keys |
| `/api/admin/settings` | POST | Save global system settings |

### User Management Behavior

- **Create user:** Email is required, auto-sets `loginId = email`, first-time password set by admin
- **Update user:** When email is changed, `loginId` is **automatically synced** to match
- **Disable user:** Toggle `status` to `DISABLED` — prevents login and search
- **Password reset:** Admin can set a new password directly (no OTP required)
- **Plan management:** Admin sets subscription type, credits, dates inline per user row

### Admin Pages

| Page | Purpose |
|---|---|
| `/admin` | Dashboard stats (total/active/disabled users, recent searches) |
| `/admin/users` | Full user table with CRUD, search, sort, pagination |
| `/admin/logs` | Search log viewer (query text, user, type, success, credits) |
| `/admin/settings` | Global throttle, cooldown, rate limits, maintenance mode |
| `/admin/mappings` | Field mapping editor (map provider response keys to normalized fields) |

---

## 6. PLAN / SUBSCRIPTION SYSTEM

### Display Logic (`src/lib/plan-display.ts`)

```
LIFETIME       → "LIFETIME ACCESS"
CREDIT         → "{N} CREDITS LEFT"
MONTHLY        → "{N} DAYS LEFT"  (days until subscriptionEndsAt)
CUSTOM_DAYS    → "{N} DAYS LEFT"  (days until subscriptionEndsAt)
Expired        → "PLAN EXPIRED"
```

### Header Display

- Search page shows a compact pill (top-right) with the plan status
- Fetched from `/api/account/status` on mount, displayed via `getPlanDisplayText()`

### Credit Deduction

- `CREDIT` type: decrements `creditsRemaining` by 1 per successful search
- `MONTHLY` / `CUSTOM_DAYS`: no credit deduction — time-limited
- `LIFETIME`: unlimited searches
- Admin sets all fields; no self-service upgrade/billing flow exists

### Expiry Detection (used in admin table + search guard)

```
isExpired(u):
  if LIFETIME → false
  if subscriptionEndsAt < now → true
  else → false
```

---

## 7. SEARCH SYSTEM

### Search Page (`/search`)

- Matrix rain canvas background
- Typing animation title ("Smart Lookup")
- Input: 10-digit mobile or 12-digit Aadhaar
- POST to `/api/search` → returns normalized results
- Cooldown timer displayed when active

### Search API (`/api/search`)

Flow:
1. Validate session (JWT cookie)
2. Check user eligibility:
   - Account disabled? → reject
   - Maintenance mode? → reject
   - Subscription expired? → reject
   - Credits ≤ 0 (for CREDIT type)? → reject
3. Abuse check (rate limiting):
   - Max searches per minute (configured in Settings)
   - Max failed searches per minute
   - Minimum 600ms gap between searches
4. Cooldown check: if `x-cooldown-until` header is in future → reject
5. Detect query type (MOBILE / RATION)
6. Call external provider API (up to 3 retries, 12s timeout)
7. Normalize response using active DB-stored field mapping
8. Log search to SearchLog table
9. Decrement credits (for CREDIT type)
10. Return result with `x-throttle-seconds` and `x-cooldown-until` headers

### Normalization

- **Mobile queries:** Mapped via admin-defined field mapping (name, phone, altPhone, address, operator, fatherName, id, email). Support "best match" detection from multi-result responses.
- **Ration queries:** Parses card info (type, district, scheme, address) and member list (name, gender, relationship, UID masked).
- **Unknown queries:** Returned as-is with a message.

### Search History

- `GET /api/search/history` — returns last 8 searches for the authenticated user
- Displayed in `/admin/logs` for admin users

---

## 8. IMPORTANT HELPERS

### `src/lib/token.ts`

- **`signAuthToken(payload)`** — Creates HS256 JWT with issuer `osiny-app`, audience `osiny-users`, 24h expiry. Uses `jose.SignJWT`.
- **`verifyAuthToken(token)`** — Validates JWT, checks issuer/audience/algorithm. Returns `AuthToken | null`.
- **DO NOT MODIFY** without understanding all consumers (login, verify-otp, forgot-password/verify, proxy middleware).

### `src/lib/auth.ts`

- **`hashPassword(password)`** — bcrypt, 10 rounds
- **`verifyPassword(password, hash)`** — bcrypt compare
- **`signToken(payload)`** — Wraps `signAuthToken()` for backward compat
- **`setAuthCookie(token)`** — Sets `session_token` cookie (httpOnly, sameSite lax, path /)
- **`clearAuthCookie()`** — Deletes `session_token` cookie
- **`getSession()`** — Reads `session_token` cookie, verifies JWT, returns payload or null
- **`requireUser()`** — Calls `getSession()`, redirects to `/signin` if null or disabled
- **`requireAdmin()`** — Calls `requireUser()`, redirects to `/dashboard` if not ADMIN
- **Note:** `cookies()` is async in Next.js 16 — all calls must be awaited

### `src/lib/mail.ts`

- Nodemailer transporter configured from `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`
- **`sendMail(to, subject, text)`** — Sends plain text email
- Used by: login OTP, forgot-password OTP, change-password OTP, change-email OTP

### `src/lib/api-response.ts`

- **`ok(data, status?)`** → `NextResponse.json({ success: true, data }, { status })`
- **`fail(message, status?)`** → `NextResponse.json({ success: false, message }, { status })`
- **`safeServerError()`** → `fail("Request failed", 500)`
- **`enforceRequestSize(request, maxBytes)`** — Checks content-length header

### `src/lib/zod-schemas.ts`

| Schema | Fields |
|---|---|
| `loginSchema` | `loginId` (email format), `password` (6-72 chars, no whitespace) |
| `searchSchema` | `query` (10 or 12 digits) |
| `changePasswordSchema` | `currentPassword`, `newPassword` |
| `createUserSchema` | `email` (required, valid email), `password`, `role`, `twoStepEnabled` |
| `updateUserSchema` | `subscriptionType`, `creditsRemaining`, `isDisabled`, `resetPassword`, `email` |
| `settingsSchema` | `defaultThrottle`, `globalCooldownSeconds`, `maxSearchesPerMinute`, `maxFailedSearchesPerMinute`, `maintenanceMode` |

### `src/lib/rate-limit.ts`

- In-memory Map store (resets on server restart)
- **`checkRateLimit(key, maxAttempts, windowMs)`** — Returns true if under limit
- Used by forgot-password: 3 OTP sends per 15 minutes per user

---

## 9. KNOWN SAFETY RULES

### Files That Should NOT Be Casually Modified

| File | Reason |
|---|---|
| `src/lib/token.ts` | JWT sign/verify — all auth depends on consistent claims (issuer, audience, algorithm) |
| `src/lib/auth.ts` | Session management, cookie handling, `requireUser/Admin` — breaking changes lock everyone out |
| `src/proxy.ts` | Auth middleware — changing matchers or redirect logic breaks routing |
| `src/services/provider.service.ts` | External API integration — changes affect all searches |
| `src/services/search.service.ts` | Core search logic — credit deduction, rate limiting, cooldown |
| `prisma/schema.prisma` | Schema changes require migration + regenerate — affects all queries |

### Auth Stability Warnings

- **JWT claims must stay in sync:** `signAuthToken()` and `verifyAuthToken()` must agree on `issuer`, `audience`, `algorithms`
- **Cookie name consistency:** `"session_token"` is used by proxy middleware, login route, verify-otp route, forgot-password/verify route — all must match
- **`cookies()` is async in Next.js 16:** Every call to `cookies()` in route handlers/server utilities must be awaited (`const store = await cookies()`)
- **Do NOT mix JWT libraries:** Login route originally used `jsonwebtoken` which was incompatible with `jose`-based `verifyAuthToken()`. All token operations must go through `signAuthToken()` / `verifyAuthToken()` from `token.ts`

### Prisma Regeneration

- After changing `schema.prisma`, run `npx prisma db push` (dev) or `npx prisma migrate dev` (production)
- On Windows, `prisma generate` may fail with `EPERM: rename` on `query_engine-windows.dll.node` — this is harmless, types ARE generated despite the error
- If LSP shows stale type errors, delete `node_modules/.prisma` + `node_modules/@prisma/client` and regenerate
- The `src/generated/` directory is auto-generated and should not be manually edited

### Email / loginId Compatibility

- `loginId` field still exists in DB and JWT — do NOT rename or remove until all consumers are updated
- `loginSchema` validates with `.email()` — old users without email (e.g., `loginId: "123456"`, `email: null`) cannot log in via the email field
- When email changes (via admin update or self-service), `loginId` MUST be synced to match

---

## 10. DEPLOYMENT NOTES

### Required Environment Variables

```
DATABASE_URL=file:./dev.db
JWT_SECRET=<random 64-char string>
PROVIDER_API_URL=https://api.provider.example.com
PROVIDER_API_KEY=<api key>
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=<gmail address>
SMTP_PASS=<app password>
```

### Database

- SQLite file-based (`dev.db` in project root) — not suitable for production at scale
- Vercel deployment requires switching to a hosted DB (PostgreSQL via Neon/PlanetScale or similar)
- Prisma migrations must run during deployment (`npx prisma migrate deploy`)
- First-run bootstrap (`ensureBootstrapData`) creates default admin user and settings automatically

### Vercel Considerations

- Serverless function timeout (max 10s on Hobby, 60s on Pro) — search provider calls have 12s timeout with 3 retries, may exceed limits
- SQLite does not work on Vercel (ephemeral filesystem) — requires PostgreSQL adapter
- `next.config.ts` lists `allowedDevOrigins` for LAN access — remove for production

### Prisma Generate

- `npx prisma generate` must run during build (`postinstall` hook or build step)
- Generated types in `node_modules/.prisma/client/` and `src/generated/`

---

## 11. KNOWN TECHNICAL DEBT

### Remaining Debug Logs

- `src/app/signin/page.tsx` — window event listeners for "HARD DEBUG" (submit, click) still active
- `src/lib/token.ts` — `console.log("[TOKEN SIGN]", payload)` and `console.log("[TOKEN VERIFY]", token.substring(0, 20))` in production code
- `src/app/api/auth/login/route.ts` — extensive `[LOGIN INPUT RAW]`, `[LOGIN VALIDATION FAILED]`, `[LOGIN NORMALIZED]`, `[LOGIN USER FOUND]`, `[LOGIN DEBUG]` logs
- `src/app/api/account/status/route.ts` — `[credits]` debug logs
- `src/app/api/account/change-password/request/route.ts` — `[CHANGE PASSWORD OTP]` and `[CHANGE PASSWORD OTP SENT]` logs
- `src/app/api/admin/users/route.ts` — `[admin]` debug logs

### Legacy loginId Compatibility

- Old users without email (`loginId: "123456"`, `email: null`) exist in DB
- Cannot log in via email (validation requires `.email()` format)
- No migration path defined for these users

### Cleanup Candidates

- **Telegram fields** on User model (9 fields) — dead code from removed Telegram OTP flow
- **Telegram route stubs** — previous `verify-telegram-otp`, `admin/telegram`, `account/telegram`, `api/telegram/webhook_disabled` routes were deleted but DB fields remain
- **`src/lib/auth.ts`** — `signToken()` is a thin wrapper around `signAuthToken()` — could be inlined
- **`src/components/floating-sidebar.tsx`** — alternate sidebar, unused (AppShell is the active one)
- **`src/app/api/account/password/route.ts`** — old direct password change (no OTP) — superseded by change-password OTP flow
- **`cookies.txt`, `cookies2.txt`, `credcookies.txt`** — leftover debug files at project root
- **`src/app/l`** — empty zero-byte file

### Future Migration Ideas

- Switch from SQLite to PostgreSQL for Vercel compatibility
- Add self-service password reset (currently admin-only password reset, OTP-based password change)
- Add billing/subscription management UI
- Replace in-memory rate limiter with DB-backed persistent rate limiting
- Remove Telegram dead code from schema and model
- Standardize API response format (some routes use `ok()` wrapper, others return raw `NextResponse.json()`)
