# Pagedot

**Live:** [https://pagedot.use-web.workers.dev](https://pagedot.use-web.workers.dev)

Pagedot is a visual feedback and bug-pinning tool for live webpages. Drop a pin on the page, and it captures a screenshot and lands in your inbox with the page URL, viewport, and comment.

## Key Features

- **Shadow DOM embeddable widget.** One script tag adds a feedback control to any site. The UI renders inside a Shadow DOM, so the host page's CSS does not leak in and the widget's styles do not leak out.
- **Automatic WebP screenshots.** The widget captures the page and compresses it to WebP at or under 150KB. If capture fails or the image cannot fit that limit, the pin is still saved with its metadata.
- **Pin Inbox (`/app`).** Review incoming pins, mark them resolved or reopen them, and delete pins. Archive or delete projects, and copy a pin as Markdown for Cursor or Linear.
- **Supabase Auth, Postgres, and Storage.** Magic-link and Google sign-in, project and pin data in Postgres with row-level security, and screenshot files in Supabase Storage.
- **Dodo Payments billing.** Hosted checkout for `solo_lifetime` and `pro_monthly`, with signed webhook verification and replay protection before a plan is updated.

## Tech Stack

- Next.js App Router, TypeScript, Tailwind CSS
- Supabase (Auth, Postgres, Storage)
- Cloudflare Workers via `@opennextjs/cloudflare`
- Dodo Payments
- Resend
- Vitest

## Quick Embed

Replace `YOUR_PROJECT_KEY` with the project key shown in the Pin Inbox.

```html
<script src="https://pagedot.use-web.workers.dev/widget.js" data-project="YOUR_PROJECT_KEY" defer></script>
```

The widget reads the project key from `data-project`.

## Local Setup

```bash
npm install
cp .env.example .env.local
```

Fill in `.env.local` with your own values. The keys in `.env.example` are:

| Key | Purpose |
| --- | --- |
| `NEXT_PUBLIC_APP_URL` | Public app origin |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key (server only) |
| `NEXT_PUBLIC_CHECKOUT_SOLO_URL` | Dodo hosted checkout link for Solo |
| `NEXT_PUBLIC_CHECKOUT_PRO_URL` | Dodo hosted checkout link for Pro |
| `DODO_SOLO_PRODUCT_ID` | Dodo product id for `solo_lifetime` |
| `DODO_PRO_PRODUCT_ID` | Dodo product id for `pro_monthly` |
| `BILLING_WEBHOOK_SECRET` | Secret used to verify billing webhooks |
| `RESEND_API_KEY` | Resend API key for owner email alerts |
| `EMAIL_FROM` | From address for those alerts |

Without the Supabase keys, the app runs in local mode and stores data on disk.

Apply the schema in the Supabase SQL editor:

```text
supabase/migrations/0001_initial.sql
```

Then start the dev server and run tests:

```bash
npm run dev
npm test
```

## Cloudflare Workers Deployment

```bash
npm run build:cf
npm run deploy:cf
```

`wrangler.jsonc` sets `nodejs_compat` and `"keep_vars": true`, so `wrangler deploy` keeps Runtime Variables and Secrets that were set in the Cloudflare dashboard.

Set these as Runtime Variables and Secrets in the Cloudflare dashboard:

- `NEXT_PUBLIC_APP_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `NEXT_PUBLIC_CHECKOUT_SOLO_URL`
- `NEXT_PUBLIC_CHECKOUT_PRO_URL`
- `DODO_SOLO_PRODUCT_ID`
- `DODO_PRO_PRODUCT_ID`
- `BILLING_WEBHOOK_SECRET`
- `RESEND_API_KEY`
- `EMAIL_FROM`

Also set `NEXT_PUBLIC_CHECKOUT_SOLO_URL` and `NEXT_PUBLIC_CHECKOUT_PRO_URL` as **Build** Variables. Checkout buttons on prerendered and client-rendered pages read those values at build time, and without them the buttons fall back to `/app?upgrade=...`.

Build without a local `.env.local` (or in Cloudflare's build environment) so local values are not inlined into the Worker bundle.
