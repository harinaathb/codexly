# Codexly

**Keep every subject. Find every file. Study in private.**

[Run locally](#getting-started) · [Security](#security)

![Next.js](https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Storage-3FCF8E?style=flat-square&logo=supabase&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Zod](https://img.shields.io/badge/Zod-4-3E67B1?style=flat-square)
![Vitest](https://img.shields.io/badge/Vitest-5-6E9F18?style=flat-square&logo=vitest&logoColor=white)
![License](https://img.shields.io/badge/License-Private-111111?style=flat-square)

Codexly is a private study vault for one person. Organize material as **Subject → Module → Books, LLM Links, Files, and Photos**. Every account is isolated by Row Level Security. There are no public pages and no public file links. A user can also send a copy of one subject to another Codexly account.

## What You Get

Sign in, create a subject, then add numbered modules and their material. The app gives you:

| Output                   | Details                                                                                              |
| :----------------------- | :--------------------------------------------------------------------------------------------------- |
| **Private vault**        | One vault per user. Every query and file is limited to the signed-in account.                        |
| **Subjects and modules** | Subjects group modules. Module numbers are unique per subject and stay in order.                     |
| **Four shelves**         | Each module holds Books, LLM Links, Files, and Photos.                                               |
| **Uploads**              | PDF, EPUB, images, and safe file types. Files stay in a private bucket.                              |
| **Full-text search**     | Search subject names, module names, item titles, link summaries, and text inside PDF and text files. |
| **Book viewer**          | PDFs open in the page. EPUB files download to your reader.                                           |
| **Sent copies**          | Send a subject with its modules, items, and files to another Codexly user.                           |
| **Vault export**         | Download a JSON index of your subjects, modules, and items. File bytes are not included.             |

## How It Works

```mermaid
flowchart LR
    A["Subject -> Module -> Book, link, file, or photo"] --> B["Zod validation and Row Level Security"]
    B --> C[("Supabase Postgres")]
    B --> D[("Private vault bucket")]
    C --> E["Dashboard, search, and JSON export"]
    D --> F["Short-lived signed URL on open or download"]
    C --> G["Subject share copy with 7-day file links"]
    G --> H["Recipient dashboard: add or ignore"]
```

1. **Sign in:** Supabase Auth checks the email and password. Middleware refreshes the session cookie and protects every app route.
2. **Build the vault:** Create a subject, then add modules and items. Zod checks the input in the browser and again on the server.
3. **Upload:** `POST /api/upload` checks the file type, size, account quota, and rate limit. The server takes text from PDF and text files, then stores the file in the private bucket.
4. **Read and search:** Postgres builds a weighted search vector from the title, summary, and extracted text. Downloads go through `/api/download/[itemId]`, which checks the session and makes a short-lived signed link.
5. **Share:** The sender makes a frozen copy of one subject. The recipient signs in with the same email, sees the share on the dashboard, and adds the copy to their own vault. Files are copied through signed links.
6. **Export:** `/api/export` returns a dated JSON index of the vault.

## Tech Stack

| Layer        | Technology                                                              |
| :----------- | :---------------------------------------------------------------------- |
| Framework    | Next.js 15 (App Router), React 19                                       |
| Language     | TypeScript, strict mode                                                 |
| Database     | Supabase Postgres with Row Level Security                               |
| File storage | Supabase Storage, private bucket                                        |
| Auth         | Supabase Auth, cookie sessions                                          |
| UI           | Tailwind CSS 3, shadcn/ui-style components, lucide icons, sonner toasts |
| Forms        | React Hook Form and Zod                                                 |
| Search       | Postgres `tsvector` with a GIN index                                    |
| PDF text     | `unpdf`                                                                 |
| Tests        | Vitest                                                                  |
| Deploy       | Vercel (Node.js runtime)                                                |

## Design System

The product uses only three brand colors. Components use semantic tokens such as `bg-background` and `text-primary`, never raw hex values.

| Token        | Hex       | Role                                        |
| :----------- | :-------- | :------------------------------------------ |
| Ink Black    | `#111111` | Text in light mode, surfaces in dark mode   |
| Cream        | `#F3EEE3` | Background in light mode, text in dark mode |
| Burnt Orange | `#D9541E` | Buttons, accents, focus rings               |

Light and dark mode work on every screen. Unit tests check contrast in both themes.

## Project Structure

```
codexly/
|-- src/
|   |-- app/
|   |   |-- (auth)/              # Login, signup, reset, verify email
|   |   |-- (app)/               # Protected shell, dashboard, subjects, modules, viewer
|   |   |-- actions/             # Server actions: auth and study data
|   |   |-- api/upload/          # File upload route
|   |   |-- api/download/        # Signed download route
|   |   |-- api/export/          # JSON vault index
|   |   |-- api/monitor/         # Optional client error forwarding
|   |   |-- auth/callback/       # Supabase email link handler
|   |   |-- globals.css          # Palette and semantic tokens
|   |   +-- layout.tsx           # Root layout and setup guard
|   |-- components/
|   |   |-- ui/                  # Button, card, input, dialog, skeleton
|   |   +-- vault/               # Subject, module, link, upload, share, delete controls
|   |-- lib/
|   |   |-- supabase/            # Browser, server, and middleware clients
|   |   |-- validation/          # Zod schemas and upload helpers
|   |   |-- env.ts               # Environment checks and upload limits
|   |   |-- extract-text.ts      # PDF and text extraction
|   |   `-- rate-limit.ts        # Shared and in-memory limiters
|   +-- middleware.ts            # Session refresh and route protection
|-- supabase/migrations/         # Six ordered SQL migrations
|-- tests/                       # Schema, RLS, upload, search, env, limit, contrast tests
|-- .env.example
|-- next.config.ts
+-- README.md
```

## Getting Started

### Prerequisites

- Node.js 20.9 or higher
- A Supabase project
- No other database or file server. Supabase provides Postgres and Storage.

### 1. Install

```bash
git clone <your-repo-url> codexly
cd codexly
npm install
```

### 2. Configure the environment

```bash
cp .env.example .env.local
```

Fill in the Supabase URL and publishable key. Without them, the app shows a **Setup required** screen and does not crash.

### 3. Run the database migrations

Run the files in `supabase/migrations/` in order, in the Supabase SQL editor or with the Supabase CLI:

1. `20261212000001_create_subjects.sql`
2. `20261212000002_create_modules.sql`
3. `20261212000003_create_items_and_storage.sql`
4. `20261212000004_add_search.sql`
5. `20261212000005_rate_limits.sql`
6. `20261213000006_add_subject_shares.sql`

Migration 3 also creates the private `vault` bucket and its storage policies. All migrations are safe to run again.

### 4. Set the auth URLs

In Supabase **Authentication → URL Configuration**:

- Set the Site URL to `http://localhost:3000`.
- Add `http://localhost:3000/**` to Redirect URLs.
- Keep email confirmation on for the real flow. New signups need a confirmed email before login.

### 5. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

For a production check:

```bash
npm run build
npm start
```

## Environment Variables

| Variable                        | Required | Description                                                |
| :------------------------------ | :------: | :--------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`      |   Yes    | Supabase project URL. Safe for the browser.                |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` |   Yes    | Supabase publishable (anon) key. Access is limited by RLS. |
| `NEXT_PUBLIC_SITE_URL`          |    No    | Canonical site URL for auth redirects behind a proxy.      |
| `SUPABASE_SERVICE_ROLE_KEY`     |    No    | Server only. The app does not need it. Never expose it.    |
| `SENTRY_DSN`                    |    No    | Sends server and client errors to Sentry when set.         |
| `MAX_UPLOAD_SIZE_MB`            |    No    | Per-file upload limit. Default `25`.                       |
| `USER_STORAGE_QUOTA_MB`         |    No    | Per-account storage quota. Default `1024`.                 |

## API Reference

Auth is handled by Supabase. The app has no custom auth endpoints.

### App routes

| Method | Route                                         | Description                                   |
| :----- | :-------------------------------------------- | :-------------------------------------------- |
| `GET`  | `/dashboard`                                  | Totals, subjects, shares, and the create form |
| `GET`  | `/dashboard/search?q=`                        | Full-text search across the vault             |
| `GET`  | `/dashboard/subjects/[id]`                    | One subject with its modules and sent copies  |
| `GET`  | `/dashboard/subjects/[id]/modules/[moduleId]` | Four shelves, upload form, and link form      |
| `GET`  | `/dashboard/items/[itemId]`                   | Book viewer                                   |

### API routes

| Method | Endpoint                 | Description                                                           |
| :----- | :----------------------- | :-------------------------------------------------------------------- |
| `POST` | `/api/upload`            | Validate, extract text, and store one file. Limit: 40 per 10 minutes. |
| `GET`  | `/api/download/[itemId]` | Check ownership, then redirect to a short-lived signed link.          |
| `GET`  | `/api/export`            | Download the JSON vault index. Limit: 10 per 10 minutes.              |
| `POST` | `/api/monitor`           | Forward a client error to Sentry when a DSN is set.                   |
| `GET`  | `/auth/callback`         | Exchange a Supabase email link for a session.                         |

### Server actions

- Auth: sign up, log in, log out, resend verification, forgot password, reset password.
- Subjects: create, rename, delete, send a copy.
- Modules: create, update, delete.
- Items: save a link, delete an item.
- Shares: accept or ignore a received subject.

Every action checks the session, validates input with Zod, and applies a rate limit.

## Security

- **Row Level Security:** Enabled and forced on `subjects`, `modules`, `items`, `subject_shares`, and `rate_limits`.
- **Ownership checks:** Policies compare `user_id = auth.uid()`. Composite foreign keys stop a module or item from pointing at another user's row.
- **Share isolation:** A share row is visible only to its sender and to the recipient email in the session token. The recipient can answer only a pending share.
- **Private files:** The `vault` bucket is not public. Storage policies limit every object to the owner's folder. The app uses short-lived signed links only.
- **No service role in the browser:** The app runs on the publishable key. RLS does the access control.
- **Validation:** Every form is checked with Zod in the browser and again on the server.
- **Rate limits:** Logged-in actions, uploads, shares, and exports use one shared Postgres counter.
- **Headers:** A Content Security Policy, HSTS, `X-Frame-Options: DENY`, `nosniff`, a referrer policy, and a permissions policy are set in `next.config.ts`.
- **Secrets:** `.env.local` is git-ignored. API keys and credentials are never committed.

## Testing

```bash
npm run test
npm run typecheck
npm run lint
```

The suite has 100 tests in 8 files. It covers:

- Zod schemas for auth, subjects, modules, links, uploads, and shares
- Storage path building, file checks, name cleanup, and byte formatting
- Migration SQL: forced RLS, owner policies, a private bucket, a generated search vector, and share rules
- Search query rules, LIKE escaping, and snippets
- Sentry DSN parsing
- Environment parsing and both rate limiters
- Color contrast in light and dark mode

The migration tests read the SQL text. They do not connect to a live database. Live policy behavior needs a Supabase project with the six migrations applied.

## Known Limits

- Search reads PDF and plain text files only. Photo OCR and EPUB text are not included.
- Extracted text is capped at 20,000 characters per file.
- Items uploaded before migration 4 are not searchable by their file text until they are replaced.
- A subject share is capped at 100 MB. Signed file links inside a share expire after 7 days, so the recipient must add it before then.
- A share does not check the recipient's free space.
- The export contains metadata only, not file bytes.
- Email delivery uses the Supabase mailer until you set custom SMTP.
- There is no account deletion or settings page yet.

## Troubleshooting

| Problem                                                           | Solution                                                                                                     |
| :---------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------- |
| The app shows **Setup required**                                  | `NEXT_PUBLIC_SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_ANON_KEY` is missing or invalid in `.env.local`.         |
| A table is missing (`PGRST205`)                                   | Run migrations 1 to 6 in the Supabase SQL editor.                                                            |
| Signup works but login says `email_not_confirmed`                 | Confirm the email, or turn on **Confirm email** and use a real inbox.                                        |
| An upload is rejected                                             | Check the file type, the 25 MB per-file limit, your quota, and the rate limit.                               |
| Search finds no text inside a PDF                                 | The file may be a scan, the text may be too long, or the item was uploaded before migration 4.               |
| A sent subject is not on the other dashboard                      | The other person needs an account with the exact email you typed, then must sign in. Codexly sends no email. |
| "Could not send the subject"                                      | Migration 6 has not run, or the subject is over 100 MB.                                                      |
| A share's files are gone                                          | The 7-day links expired. Send the subject again.                                                             |
| Form posts fail on plain `http://localhost` after `npm run build` | Production adds `upgrade-insecure-requests`. Use `npm run dev`, or serve over HTTPS.                         |
| The dev server shows blank pages or 404 chunks after a build      | Stop the dev server, delete `.next`, and start `npm run dev` again.                                          |

## License

Private project. No license is granted.
