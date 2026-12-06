# YouTube Music Pull

Paste a YouTube video, playlist, Shorts or @channel link. The app shows thumbnail cards with titles, channel, dates, views and a best-guess artist and track, and exports CSV or JSON.

## v1 scope

- Link paste, cards with thumbnails, CSV and JSON export
- Links: single videos, playlists, Shorts, @channel handles
- The YouTube API key stays on the server

## Not in v1 (planned next)

- Supabase email login
- Saving history of exports and searches to Supabase
- Trending South African music page
- Track-ID (decided later)

## Setup

1. Get a YouTube Data API key: Google Cloud Console, enable "YouTube Data API v3", then create an API key.
2. Copy `.env.example` to `.env.local` and paste the key:

   ```
   YOUTUBE_API_KEY=your_key_here
   ```

3. Install and run:

   ```
   npm install
   npm run dev
   ```

   Open http://localhost:3000.

## Deploy to Vercel

1. Push this folder to a GitHub repo, then import it in Vercel.
2. In Project Settings, add the environment variable `YOUTUBE_API_KEY` (Production and Preview).
3. Deploy. Do not add the key with a `NEXT_PUBLIC_` prefix, which would expose it to browsers.

## Notes

- The artist and track split is a guess from the title. Check it before you publish anything.
- The app downloads no audio. It reads only the API's titles, metadata and thumbnails.
- API quota is shared by everyone who uses the key. Large channel pulls use more of it.
