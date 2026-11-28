# What To Watch

A free app that suggests a movie or TV series you can watch right now on the services you already have. It runs on the web, iPhone, Android and Mac from one codebase (Expo / React Native).

## How it works

1. Pick **movie or TV series**, a **mood** and a **length**.
2. The app looks up titles on [TMDB](https://www.themoviedb.org) that are streaming in your country on **your services**, plus **free services** (Tubi, Pluto TV and similar) if you leave that switched on.
3. You get a few suggestions with where to watch each one. Tap **Not this** for another, **Seen it** to never see it again, or **+ Save** to add it to your watchlist.

Under **How well rated?** you can ask for **Good** or **Great** titles only. In **Settings → Ratings** you choose which scores to use: **IMDb**, **Rotten Tomatoes**, **TMDB**, or any mix. With more than one picked, a title has to clear the bar on all of them that have a score.

Your country comes from your device settings by default and can be changed in **Settings**. Everything you choose is stored on your device only. There are no accounts.

## Run it on your Mac

You need [Node.js](https://nodejs.org) 22 or newer and a free [TMDB API key](https://www.themoviedb.org/settings/api).

```bash
npm install
cp .env.example .env.local     # then paste your key after EXPO_PUBLIC_TMDB_API_KEY=
npm run web                    # opens in your browser
```

`.env.local` is ignored by git, so your key never ends up in the repo.

For IMDb and Rotten Tomatoes ratings, also get a free [OMDb key](https://www.omdbapi.com/apikey.aspx) (choose FREE, 1,000 lookups a day) and add it as `EXPO_PUBLIC_OMDB_API_KEY=` in `.env.local`. Without it the app uses TMDB ratings. Lookups are cached on the device for a week to save quota.

## Try it on your phone (free, no developer account)

1. Install **Expo Go** from the App Store or Google Play.
2. On your Mac run `npx expo start`.
3. Scan the QR code with your iPhone camera (or with Expo Go on Android). Your phone and Mac need to be on the same Wi-Fi.

## The web version

Every push to `main` builds the web app and publishes it to GitHub Pages with [`.github/workflows/deploy-web.yml`](.github/workflows/deploy-web.yml). One-time setup in the GitHub repo:

1. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
2. **Settings → Secrets and variables → Actions → New repository secret** named `TMDB_API_KEY` with your key. Add `OMDB_API_KEY` the same way for IMDb and Rotten Tomatoes ratings.

Note: an app with no server has to ship the TMDB key inside the web page, so anyone can see it. That's normal for TMDB's free read-only keys. If it is ever abused, regenerate it on TMDB and update the secret.

## Project layout

```
App.tsx                  tabs and app state
src/tmdb.ts              TMDB client (discover, providers, where to watch)
src/data.ts              moods → genres, length options
src/ratings.ts           IMDb / Rotten Tomatoes scores via OMDb, with on-device cache
src/storage.ts           on-device storage (prefs, watchlist, hidden titles)
src/screens/             Discover, Results, Watchlist, Settings
src/components/          shared UI and the title card
```

## Roadmap

- "Ask in your own words": type "funny, short, on Netflix" and turn it into filters (no paid AI).
- Learn from what you save and mark as seen.
- Group mode for picking together.
- Apple TV and Android TV builds; a Samsung TV (Tizen) web build.

## Credits

Movie and TV data from [TMDB](https://www.themoviedb.org). Streaming availability by [JustWatch](https://www.justwatch.com). IMDb and Rotten Tomatoes scores via [OMDb](https://www.omdbapi.com). This product uses the TMDB API but is not endorsed or certified by TMDB.
