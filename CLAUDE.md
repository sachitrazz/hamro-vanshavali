# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Frontend (Vite dev server on port 5180)
cd frontend && npm run dev

# Backend (Express on port 5000)
cd backend && npm run dev        # uses nodemon for auto-reload
node backend/server.js           # one-shot start

# Build
cd frontend && npm run build     # tsc -b && vite build

# Type check (no emit)
cd frontend && npx tsc -b --noEmit

# Lint
cd frontend && npm run lint
```

After editing `backend/server.js`, kill the old process and restart:
```powershell
Get-NetTCPConnection -LocalPort 5000 | Select-Object -ExpandProperty OwningProcess | ForEach-Object { Stop-Process -Id $_ -Force }
node backend/server.js
```

## Architecture

Two-process app: Vite SPA (React 19 + TypeScript + Tailwind v4) + Express 5 backend.

**Persistence**: **MySQL/MariaDB**, multi-tenant. Connection via `DB_*` env vars (`backend/db/pool.js`); schema in `backend/db/schema.js` (`ensureSchema()` runs on boot); all data access goes through `backend/db/store.js`, every function scoped by `familyId`. Tables: `families` (one row per tenant/subdomain) + `users`, `members`, `news`, `audit_log` all carrying `family_id` with `ON DELETE CASCADE`. Members are stored as JSON in `members.data` (+ indexed `father_id`/`generation_level`). **MariaDB returns JSON columns as strings** — `store.js` parses them via `parseJson()`; don't assume the driver parses JSON. The old `backend/data/*.json` files are the pre-migration snapshot (kept, gitignored); `scripts/migrate-json.js <subdomain>` imported them.

**Multi-tenancy**: each family = one subdomain (e.g. `khaakhamaanmajhiyaan.banshavali.com`). The frontend sends an `X-Tenant` header derived from its subdomain (`lib/api.ts` `currentTenant()`); on localhost it sends none and the backend falls back to `DEFAULT_TENANT`. `resolveTenant` middleware maps subdomain→family and sets `req.familyId`; **all routes below it are tenant-scoped**. Auth tokens carry the `fam` (familyId) claim, and `requireAuth` rejects a token used against a different tenant. Provision a new family with `scripts/provision-family.js <subdomain> "<Name>" <adminUser> <adminPass>`.

**Auth**: HMAC-signed tokens. Frontend stores token as `hamro_admin_token` and user object as `hamro_admin_user` in `localStorage`. Roles: `"admin"` | `"editor"`. Middleware: `requireAuth` → `requireAdmin`.

**Context provider stack** (outermost to innermost in `App.tsx`):
```
AuthProvider → FamilyProvider → LanguageProvider → ThemeProvider → BrowserRouter
```

**Route structure**: Public routes (`/`, `/members`, `/tree`, `/lineage`, `/branches`, `/about`, `/news`) are open. `/admin/*` is gated by `ProtectedRoute` using `AuthContext`.

**Family tree model**: Single-root hierarchy via `fatherId` on `Person`. Use `buildFamilyIndex(members)` (from `lib/relationships.ts`) wrapped in `useMemo` for O(1) lookups — `{byId: Map<id,Person>, childrenByFather: Map<id,Person[]>}`.

**`Admin.tsx`** is one large file containing the entire admin panel: sidebar nav, and all sub-pages (`Dashboard`, `MembersPage`, `MemberForm`, `UsersPage`, `SettingsPage`, etc.) as internal functions. `ProtectedRoute` wraps `/admin/*` in the router.

## Key patterns

**Bilingual text** — `useLang()` from `LanguageContext` exposes `t(en, ne)`:
```tsx
const { t, memberName, lang } = useLang();
t("Members", "सदस्यहरू")  // returns the right string for current lang
memberName(person)           // uses nameNe if set, else auto-transliterates
```

**Devanagari auto-transliteration** — `transliterateName(fullName)` in `lib/transliterate.ts`. Uses a curated `NAME_NE` dictionary for known names, phonetic fallback for others.

**Photo URLs** — always pass through `resolvePhotoUrl(url)` from `lib/api.ts` before rendering. Handles relative paths and missing values.

**API requests** — all go through `request<T>(path, options?)` in `lib/api.ts`. Base URL from `VITE_API_BASE_URL` env var.

**Dark mode** — `useTheme()` from `ThemeContext` toggles `.dark` class on `<html>`, persisted to `localStorage["hamro-theme"]`. Dark overrides live in `index.css` as scoped CSS rules (not Tailwind `dark:` variants).

**Fonts** — Noto Serif + Noto Serif Devanagari loaded from Google Fonts in `index.html`. Wired as `--font-serif` in `index.css`. Use `font-serif` Tailwind class for mixed-script text to avoid Devanagari line-height issues with system fonts.

## Public vs. private API endpoints

`GET /team` — public (no auth), returns `{id, username, displayName, role, photoUrl, bio, email, phone}`. Used by the public About page, which renders the team's email/phone as contact links. The archive keepers' contact is intentionally public ("Contact admin" on Home links to About). Never expose `passwordHash` or any other field here.

`GET /users` — requires `requireAuth` + `requireAdmin`. Returns full user objects via `publicUser()` (strips `passwordHash`).

Team profiles (photo, displayName, email, phone, bio, role) are edited in **Admin → About Page**, which is also where past **contributors** (book authors, elders — `family.contributors`) are managed. `PUT /family` is a **merge** over the existing record, so the About page and Settings page never clobber each other's fields.

## Import casing

`person.ts` must be imported as `../types/person` (lowercase p). Capital-P import (`../types/Person`) compiles on Windows but breaks on case-sensitive systems and trips TypeScript in CI.

## Security model

- **All mutating routes require `requireAuth`**; user management, settings, backups, and audit are `requireAdmin`. Only `GET /members`, `/family`, `/team`, `/news`, `/health` and `/uploads/*` are public.
- **Tokens** are HMAC-signed and now carry `exp` (default 7-day TTL, `TOKEN_TTL_MS`). `verifyToken` rejects expired *and* legacy (no-`exp`) tokens. The frontend `request()` helper auto-clears the session and redirects to `/admin/login?expired=1` on any 401 while a token was held.
- **`AUTH_SECRET`** must be set (>= 32 chars) in production or the server refuses to boot. See `backend/.env.example`.
- **Login** is rate-limited (10 / 15 min / IP) with a constant-time dummy-hash compare to prevent user enumeration; password reset is limited to 5 / hour / IP. Limiters are in-memory (per process).
- **CORS** is an allowlist (`APP_URL` + `CORS_ORIGINS`, plus localhost dev ports when not production). **Security headers** (nosniff, frame-deny, no-referrer, HSTS in prod) are set globally; `x-powered-by` is disabled.
- **Passwords** minimum 8 chars (`PASSWORD_MIN_LENGTH`), bcrypt-hashed. Uploads are auth-gated, image-mime-validated, and capped at 1 MB.
- **Master account** (`isMaster`): only its owner can change its password/role or delete it — enforced in `PUT/DELETE /users/:id`.
- The 500 error handler hides internals in production.

## Visibility settings

`VisibilitySettings` (10 boolean keys) controls which fields show publicly on member profiles. Stored in `family.json` under `visibility`. Defaults in `lib/visibility.ts` via `mergeVisibility()`. Admin can toggle these in Settings → Public Visibility.
