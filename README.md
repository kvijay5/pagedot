# Pagedot

Zero-login live webpage visual feedback and bug pinning powered by an isolated Shadow DOM widget, Next.js 16, and Supabase.

## Key Features

- **Embeddable Shadow DOM Widget (`src/widget/widget.ts`)** — Bundled with `esbuild` to a standalone IIFE (`public/widget.js`) so styles never leak into or collide with host pages.
- **Visual Pinning & Screenshot Capture** — Pin feedback directly on live DOM elements with `modern-screenshot` capture and metadata stored per project.
- **Interactive Landing Sandbox** — Try pinning feedback directly from the landing page without signing in.
- **Workspace & Export API** — Authenticated workspace (`/app`) backed by pluggable local or Supabase stores, pin export endpoint (`/api/pins/[id]/export`), project CRUD, billing checkout, and webhook routes.
- **Edge Deployment Ready** — Configured for Cloudflare Workers via `@opennextjs/cloudflare` and `wrangler.jsonc`.

## Architecture & Stack

| Layer | Technologies |
| :--- | :--- |
| **App & UI** | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide Icons |
| **Widget** | Standalone TypeScript → `esbuild` IIFE (`public/widget.js`), Shadow DOM, `modern-screenshot` |
| **Data & Auth** | Supabase (`@supabase/ssr`, `@supabase/supabase-js`), SQL migration (`supabase/migrations/0001_initial.sql`), local store adapter |
| **Testing & Edge** | Vitest, OpenNext Cloudflare Workers, Wrangler |

## Project Structure

```text
src/
├── app/
│   ├── api/            # auth, projects, pins, export, screenshots, widget config, billing, webhooks
│   ├── app/            # Workspace UI
│   └── auth/callback/  # Supabase auth callback
├── components/
│   ├── landing/        # LandingPage and LiveSandbox
│   └── workspace/      # AuthGate, PinCard, UpgradeModal, WorkspaceClient
├── lib/
│   ├── store/          # Local & Supabase store adapters + tests
│   └── *.ts            # auth, billing, notifications, pin utils, screenshot helpers
└── widget/
    └── widget.ts       # Embeddable Shadow DOM feedback widget
supabase/migrations/
└── 0001_initial.sql
```

## Quick Start

```bash
npm install
cp .env.example .env.local   # Configure Supabase & optional billing keys
npm run build:widget         # Compile src/widget/widget.ts -> public/widget.js
npm run dev                  # Start Next.js at http://localhost:3000
```

### Scripts

```bash
npm test            # Run Vitest suite
npm run typecheck   # Strict TypeScript check
npm run lint        # ESLint
npm run build       # Build widget bundle + Next.js production app
npm run build:cf    # Build for Cloudflare Workers via OpenNext
```
