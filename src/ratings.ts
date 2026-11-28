// IMDb and Rotten Tomatoes scores come from OMDb (free key, 1,000 requests a day).
// TMDB gives us the IMDb id; OMDb looks it up. Results are cached on the device to save quota.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { imdbId, Title } from './tmdb';

export type RatingSource = 'tmdb' | 'imdb' | 'rt';

export interface Scores {
  tmdb: number | null; // 0-10
  imdb: number | null; // 0-10
  rt: number | null; // 0-100 (Tomatometer)
}

export const OMDB_KEY = process.env.EXPO_PUBLIC_OMDB_API_KEY ?? '';
export const hasOmdb = () => OMDB_KEY.length > 0;

export const SOURCE_LABEL: Record<RatingSource, string> = {
  tmdb: 'TMDB',
  imdb: 'IMDb',
  rt: 'Rotten Tomatoes',
};

// "Good" and "Great" thresholds per source.
export const THRESHOLDS: Record<'good' | 'great', Record<RatingSource, number>> = {
  good: { tmdb: 7, imdb: 7, rt: 75 },
  great: { tmdb: 8, imdb: 8, rt: 90 },
};

export function formatScore(source: RatingSource, v: number) {
  return source === 'rt' ? `${Math.round(v)}%` : v.toFixed(1);
}

const CACHE_KEY = 'wtw.omdb.v1';
const MAX_CACHED = 800;
const WEEK = 7 * 24 * 3600 * 1000;
type Cached = { imdb: number | null; rt: number | null; at: number };
let cache: Record<string, Cached> | null = null;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
const inflight = new Map<string, Promise<Scores>>();

async function loadCache() {
  if (cache) return cache;
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY);
    cache = raw ? JSON.parse(raw) : {};
  } catch {
    cache = {};
  }
  return cache!;
}

function persist() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    if (!cache) return;
    const entries = Object.entries(cache).sort((a, b) => b[1].at - a[1].at).slice(0, MAX_CACHED);
    cache = Object.fromEntries(entries);
    AsyncStorage.setItem(CACHE_KEY, JSON.stringify(cache)).catch(() => {});
  }, 500);
}

function parse(v: string | undefined, kind: 'imdb' | 'rt'): number | null {
  if (!v || v === 'N/A') return null;
  const n = parseFloat(kind === 'rt' ? v.replace('%', '') : v.split('/')[0]);
  return Number.isFinite(n) ? n : null;
}

async function fetchOmdb(id: string): Promise<{ imdb: number | null; rt: number | null }> {
  const res = await fetch(`https://www.omdbapi.com/?apikey=${encodeURIComponent(OMDB_KEY)}&i=${encodeURIComponent(id)}`);
  if (!res.ok) throw new Error(`OMDb ${res.status}`);
  const data = await res.json();
  if (data.Response === 'False') {
    // "Movie not found!" is a real answer; quota and key errors are not, so don't cache those.
    if (/not found/i.test(data.Error ?? '')) return { imdb: null, rt: null };
    throw new Error(data.Error ?? 'OMDb error');
  }
  const rt = (data.Ratings ?? []).find((r: { Source: string }) => r.Source === 'Rotten Tomatoes')?.Value;
  return { imdb: parse(data.imdbRating, 'imdb'), rt: parse(rt, 'rt') };
}

export async function getScores(t: Title): Promise<Scores> {
  const base: Scores = { tmdb: t.votes > 0 ? t.rating : null, imdb: null, rt: null };
  if (!hasOmdb()) return base;
  const key = `${t.mediaType}:${t.id}`;
  const c = (await loadCache())[key];
  if (c && Date.now() - c.at < WEEK) return { ...base, imdb: c.imdb, rt: c.rt };
  if (inflight.has(key)) return inflight.get(key)!;
  const p = (async () => {
    try {
      const id = await imdbId(t.mediaType, t.id);
      const r = id ? await fetchOmdb(id) : { imdb: null, rt: null };
      cache![key] = { ...r, at: Date.now() };
      persist();
      return { ...base, ...r };
    } catch {
      return base;
    } finally {
      inflight.delete(key);
    }
  })();
  inflight.set(key, p);
  return p;
}

// A title passes if every selected source that has a score meets the bar, and at least one does.
export function passes(s: Scores, sources: RatingSource[], level: 'good' | 'great') {
  let any = false;
  for (const src of sources) {
    const v = s[src];
    if (v == null) continue;
    any = true;
    if (v < THRESHOLDS[level][src]) return false;
  }
  return any;
}
