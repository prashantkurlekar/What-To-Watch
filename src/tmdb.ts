// Small TMDB client. Docs: https://developer.themoviedb.org/reference
// Watch-provider data on TMDB comes from JustWatch and must be credited in the app.

export type MediaType = 'movie' | 'tv';

export interface Provider {
  provider_id: number;
  provider_name: string;
  logo_path: string | null;
  display_priority?: number;
}

export interface Title {
  id: number;
  mediaType: MediaType;
  name: string;
  year: string;
  overview: string;
  rating: number;
  votes: number;
  posterPath: string | null;
}

export interface WhereToWatch {
  link?: string;
  subscription: Provider[];
  free: Provider[];
  rent: Provider[];
}

export interface Country {
  iso_3166_1: string;
  english_name: string;
}

const BASE = 'https://api.themoviedb.org/3';
const IMG = 'https://image.tmdb.org/t/p';

export const TMDB_KEY = process.env.EXPO_PUBLIC_TMDB_API_KEY ?? '';

export function hasKey() {
  return TMDB_KEY.length > 0;
}

export function imageUrl(path: string | null, size: 'w92' | 'w342' | 'w500' = 'w342') {
  return path ? `${IMG}/${size}${path}` : undefined;
}

async function get<T>(path: string, params: Record<string, string | number | undefined> = {}): Promise<T> {
  const query = new URLSearchParams({ api_key: TMDB_KEY });
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') query.set(k, String(v));
  }
  const res = await fetch(`${BASE}${path}?${query.toString()}`);
  if (!res.ok) throw new Error(`TMDB ${res.status} on ${path}`);
  return (await res.json()) as T;
}

export async function getCountries(): Promise<Country[]> {
  const list = await get<{ results: Country[] }>('/watch/providers/regions');
  return [...list.results].sort((a, b) => a.english_name.localeCompare(b.english_name));
}

export async function getProviders(type: MediaType, region: string): Promise<Provider[]> {
  const data = await get<{ results: Provider[] }>(`/watch/providers/${type}`, { watch_region: region });
  return [...data.results].sort((a, b) => (a.display_priority ?? 999) - (b.display_priority ?? 999));
}

interface RawResult {
  id: number;
  title?: string;
  name?: string;
  release_date?: string;
  first_air_date?: string;
  overview: string;
  vote_average: number;
  vote_count: number;
  poster_path: string | null;
}

function toTitle(r: RawResult, mediaType: MediaType): Title {
  const date = r.release_date ?? r.first_air_date ?? '';
  return {
    id: r.id,
    mediaType,
    name: r.title ?? r.name ?? 'Untitled',
    year: date.slice(0, 4),
    overview: r.overview,
    rating: r.vote_average,
    votes: r.vote_count,
    posterPath: r.poster_path,
  };
}

export interface DiscoverQuery {
  type: MediaType;
  region: string;
  providerIds: number[];
  includeFree: boolean;
  genres: number[]; // matched with OR
  maxRuntime?: number;
  minTmdb?: number;
  page: number;
}

// Runs one discover call: titles on the user's services, plus (optionally) titles that are free or ad-supported.
export async function discover(q: DiscoverQuery): Promise<{ titles: Title[]; totalPages: number }> {
  const common = {
    watch_region: q.region,
    with_genres: q.genres.length ? q.genres.join('|') : undefined,
    'with_runtime.lte': q.maxRuntime,
    'vote_count.gte': q.type === 'movie' ? 150 : 60,
    'vote_average.gte': q.minTmdb,
    sort_by: 'popularity.desc',
    include_adult: 'false',
    page: q.page,
  };
  const calls: Promise<{ results: RawResult[]; total_pages: number }>[] = [];
  if (q.providerIds.length) {
    calls.push(
      get(`/discover/${q.type}`, {
        ...common,
        with_watch_providers: q.providerIds.join('|'),
        with_watch_monetization_types: 'flatrate',
      }),
    );
  }
  if (q.includeFree || !q.providerIds.length) {
    calls.push(get(`/discover/${q.type}`, { ...common, with_watch_monetization_types: 'free|ads' }));
  }
  const pages = await Promise.all(calls);
  const seen = new Set<number>();
  const titles: Title[] = [];
  for (const p of pages) {
    for (const r of p.results) {
      if (seen.has(r.id) || !r.poster_path) continue;
      seen.add(r.id);
      titles.push(toTitle(r, q.type));
    }
  }
  return { titles, totalPages: Math.max(1, ...pages.map((p) => Math.min(p.total_pages, 20))) };
}

export async function whereToWatch(type: MediaType, id: number, region: string): Promise<WhereToWatch> {
  const data = await get<{ results: Record<string, any> }>(`/${type}/${id}/watch/providers`);
  const r = data.results[region] ?? {};
  return {
    link: r.link,
    subscription: r.flatrate ?? [],
    free: [...(r.free ?? []), ...(r.ads ?? [])],
    rent: r.rent ?? [],
  };
}

export async function imdbId(type: MediaType, id: number): Promise<string | null> {
  const data = await get<{ imdb_id?: string | null }>(`/${type}/${id}/external_ids`);
  return data.imdb_id || null;
}
