# M.Y. Diary

A multilingual couple's diary PWA built with React, Vite, TypeScript, Tailwind
CSS, shadcn/ui, Supabase, and Three.js. It includes shared plans and calendar
features, diary entries, album and photo tools, games, notifications, and
Google Calendar synchronization.

## Prerequisites

- Node.js
- pnpm 8.10.0 (the version declared in `package.json`)
- A Supabase project

## Installation

```shell
pnpm install
```

Create a `.env` file in the repository root. The Supabase values are required
for the app to start:

```dotenv
VITE_SUPABASE_URL=<your-supabase-project-url>
VITE_SUPABASE_ANON_KEY=<your-supabase-anon-key>

# Optional features
VITE_VAPID_PUBLIC_KEY=<public-vapid-key>
VITE_GOOGLE_CLIENT_ID=<google-oauth-client-id>
```

`.env` is ignored by Git. The VAPID private key and Google client secret must
remain in Supabase secrets, not in this file.

## Supabase setup

Apply the migrations in `supabase/migrations/` to your project. With the
Supabase CLI linked to the project:

```shell
pnpm exec supabase db push
```

You can also run each SQL file through the Supabase dashboard's SQL Editor.
The migrations add the application tables and RLS policies, as well as
notifications, calendar synchronization, reminders, diary, games, and album
features.

For background web push and scheduled reminders, follow:

- `supabase/functions/notify-partner/README.md`
- `supabase/functions/dispatch-reminders/README.md`

Google Calendar setup is also covered in the frontend and Edge Function code;
`VITE_GOOGLE_CLIENT_ID` enables the browser OAuth flow.

## Development

```shell
pnpm run dev
```

Vite serves the app locally and watches `src/`. The root component is
`src/App.tsx`; `src/main.tsx` is the browser entry point. The `@/` alias resolves
to `src/`, as configured in `vite.config.ts`.

## Validation

```shell
pnpm run test
pnpm run lint
pnpm run build
```

Use `pnpm run test` for Vitest unit tests and `pnpm run lint` for the source
lint check. `pnpm run build` creates the production bundle in `dist/`.

## Preview a production build

```shell
pnpm run preview
```

Run `pnpm run build` first so the preview server has an existing `dist/`
directory.

## Project structure

- `src/App.tsx` - router, providers, and root application shell
- `src/main.tsx` - React entry point and PWA service-worker registration
- `src/pages/` - routed screens
- `src/components/` - application and shadcn/ui components
- `src/hooks/` - application hooks and Supabase integrations
- `src/lib/` - domain logic, tests, and service clients
- `src/index.css` - global styles
- `tailwind.config.ts` - Tailwind theme configuration
- `public/sw.js` - PWA service worker
- `supabase/migrations/` - database schema and policy migrations
- `supabase/functions/` - Supabase Edge Functions
