# FreehandCV

A 100% free resume editor. Plan and decisions: [docs/WEB-UYGULAMA-PLANI.md](docs/WEB-UYGULAMA-PLANI.md).
Naming rules (Turkish → English) for code and data: [docs/GLOSSARY.md](docs/GLOSSARY.md).

## Running locally

Requirements: Node 24, Bun 1.4, Docker.

```bash
bun install
cp .env.example .env            # fill BETTER_AUTH_SECRET: openssl rand -base64 32
bun run db:up                      # Postgres 17, localhost:5433
bun run db:migrate
bun run content:seed               # starter landing content (tr, en) and site settings
bun run admin:create <email> <password> "Full Name"
bun run dev
```

- Site: http://localhost:3000 (Turkish), http://localhost:3000/en
- Admin: http://localhost:3000/admin — two-factor authentication (TOTP) is set up on first sign-in.

## Commands

| Command | Purpose |
|---|---|
| `bun run dev` / `bun run build` | Dev server / production build |
| `npm run deploy` | On the server: pulls, installs, builds and applies migrations; restart the app afterwards |
| `bun run typecheck`, `bun run lint` | Type and lint checks |
| `bun run db:generate` | Generates a SQL migration from schema changes (`drizzle/`) |
| `bun run db:migrate` | Applies migrations |
| `bun run db:studio` | Drizzle Studio |
| `bun run admin:create` | Creates an admin account or promotes an existing one |
| `bun run content:seed` | Writes starter content (leaves existing rows untouched) |
| `bun run data:convert-legacy` | One-off: converts Turkish-keyed JSON (pages, site settings, resumes) to the English shape |
| `bun run test` | Vitest unit tests |
| `bun run test:e2e` | Playwright checks against `freehandcv_test` only |

## Admin account

Create an administrator after running migrations:

```bash
bun run admin:create admin@example.com 'a-password-of-at-least-10-characters' "Full Name"
```

Quote the password to protect shell special characters. The command reads `DATABASE_URL` from
`.env`, normalizes the email address, and creates the password with Better Auth's hashing function.
If the account already exists, it only grants the admin role; it does not reset that account's
password. Set up two-factor authentication on first admin sign-in.

## Directories

```
src/app/[locale]/(site)       public site (static, indexed)
src/app/[locale]/(app)        editor and dashboard (noindex)
src/app/[locale]/(admin)      admin panel (role + TOTP protected)
src/server/                   business logic, database, auth — server only
src/server/db/schema/         Drizzle schema (all tables from plan section 5)
src/actions/                  Server Actions called from the client
src/client/                   browser-side helpers (auth client, editor store)
src/lib/                      pure code shared by both sides (resume engine, blocks, SEO)
src/components/               React components (resume, editor, site, account, admin)
src/blocks/                   CMS block components
src/i18n/                     next-intl: locales, localized paths
messages/<locale>/            UI translations, one file per namespace
```

## Deployment

Production runs on a server managed with aaPanel: the standalone Next.js build under PM2 behind
Nginx, PostgreSQL on the same machine, uploaded media in a folder outside the app (`MEDIA_DIR`).
Step by step (Turkish): [docs/DEPLOY-AAPANEL.md](docs/DEPLOY-AAPANEL.md). The `Dockerfile` builds the
same app as an image that applies migrations on startup, for hosts that prefer containers.
Environment variables match `.env.example`; `BETTER_AUTH_URL` and `NEXT_PUBLIC_SITE_URL` must be
the live address (`https://freehandcv.com`).

## Tests and databases

End-to-end runs **never** use the development database; they use a separate `freehandcv_test`
database (same Postgres). To point the server at it:

```bash
DATABASE_URL=postgres://freehandcv:freehandcv@localhost:5433/freehandcv_test bun run start
```

Next to a running `bun run dev`, a second dev server on the test database needs its own build folder:

```bash
NEXT_DIST_DIR=.next-test DATABASE_URL=postgres://freehandcv:freehandcv@localhost:5433/freehandcv_test \
  BETTER_AUTH_URL=http://localhost:3100 NEXT_PUBLIC_SITE_URL=http://localhost:3100 bun run dev -p 3100
```

The automated suite requires `TEST_DATABASE_URL` explicitly and refuses any database name other
than `freehandcv_test`. Create that database with an account that has `CREATEDB` permission first.
The runner applies migrations and starts its own server at `localhost:3100`; it never reuses a
development server. Email delivery and Google OAuth are disabled for the test server.

```bash
bunx playwright install chromium
TEST_DATABASE_URL=postgres://freehandcv:freehandcv@localhost:5433/freehandcv_test bun run test:e2e
```

GitHub Actions provisions an isolated PostgreSQL service and runs type checking, lint, unit tests,
and the browser suite against a production build (`E2E_PRODUCTION=1`). The browser suite covers HTTP 404/localization, official
template/category availability, account-export isolation, password reset/session revocation, and
rejection of unverified/suspended sign-ins. It creates synthetic fixtures and removes them afterward.
Resume mutations, admin moderation and PDF output still need further integration coverage.

## Google sign-in and One Tap

Step-by-step guide (consent screen, publishing, common errors): [docs/GOOGLE-SIGN-IN.md](docs/GOOGLE-SIGN-IN.md).

1. [Google Cloud Console](https://console.cloud.google.com/apis/credentials) → **Create credentials → OAuth client ID → Web application**.
2. **Authorized JavaScript origins:** `http://localhost:3000`, `https://freehandcv.com`
3. **Authorized redirect URIs:** `http://localhost:3000/api/auth/callback/google`,
   `https://freehandcv.com/api/auth/callback/google`
4. Put `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and the same ID as `NEXT_PUBLIC_GOOGLE_CLIENT_ID`
   in `.env`; restart the server. Google buttons are hidden while these are empty.

## Contributing and security

See [CONTRIBUTING.md](CONTRIBUTING.md). Report vulnerabilities privately as described in
[SECURITY.md](SECURITY.md), never in a public issue.

## License

[GNU Affero General Public License v3.0](LICENSE) (`AGPL-3.0-only`). You may use, change and
host FreehandCV, including commercially; if you run a modified version as a public service, you
must offer its source code to your users under the same license. This keeps every hosted copy
as open as this one.

The license covers the code and the bundled content (example resumes, guides, templates).
It does not grant rights to the FreehandCV name or logo: a fork you host publicly needs its own
name.
