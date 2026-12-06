# YouTube Music Pull

Paste a YouTube video, playlist, Shorts or @channel link, or load trending music by country. Results show as thumbnail cards with a best-guess artist and track, export to CSV or JSON, and every pull is saved to your history.

## Pages

- `/` Pull a link
- `/trending` Most popular music videos by country (South Africa by default). Loads are not saved automatically; use "Save to History".
- `/history` Your last 100 pulls and trending snapshots, each re-openable and exportable
- `/login` Email and password sign-in (Supabase)

Everything except `/login` needs you to be signed in. Only emails listed in `ALLOWED_EMAILS` get in (checked in `proxy.ts`).

## Environment variables

| Name | Where it's used | Secret? |
|---|---|---|
| `YOUTUBE_API_KEY` | Server only | Yes |
| `NEXT_PUBLIC_SUPABASE_URL` | Browser and server | No (public by design) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Browser and server | No (public by design; Row Level Security protects data) |
| `ALLOWED_EMAILS` | Server only | No. Comma-separated; empty means any signed-in user |

Copy `.env.example` to `.env.local` and fill in `YOUTUBE_API_KEY`.

## Daily snapshots

On Trending, "Snapshot this daily" saves the country (and genre) to `snapshot_watches`.
Vercel Cron calls `/api/cron/snapshots` once a day (see `vercel.json`, 04:00 UTC = 06:00 SAST;
on the Hobby plan it can run any time within that hour). Each run adds a "Daily" row to History.

Needs `SUPABASE_SERVICE_ROLE_KEY` and `CRON_SECRET` set in Vercel. Genre snapshots cost about
101 YouTube quota units each, so the job runs at most 40 genre snapshots a day; charts cost 1.

## Database setup (once)

Run the files in `supabase/migrations/` in order in the Supabase dashboard: SQL Editor, New query, paste, Run. It creates the `pulls` table with Row Level Security so each user only sees their own history.

## Supabase auth settings (once)

In Supabase: Authentication, URL Configuration:

- Site URL: `https://yt-music-pull.vercel.app`
- Redirect URLs: add `https://yt-music-pull.vercel.app/**` and `http://localhost:3000/**`

This makes the email confirmation link come back to the app.

## Run locally

```
npm install
npm run dev
```

Requires Node.js 22 or newer (the Supabase client needs it).

## Checks

```
npm run typecheck   # TypeScript
npm run lint        # ESLint (Next.js rules)
npm test            # Vitest unit tests in tests/
npm run build       # production build
```

Tests cover link parsing, CSV export, the daily snapshot job (with YouTube and the database faked) and the Trending API's save behaviour. They never call YouTube or Supabase.

## Notes

- The artist and track split is a guess from the title.
- No audio is downloaded. Only titles, metadata and thumbnails from the YouTube API.
- Trending uses YouTube's "most popular" chart for the Music category in the chosen country.
