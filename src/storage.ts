import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Title } from './tmdb';
import type { RatingSource } from './ratings';

// Everything is stored on this device only. No accounts.
export interface Prefs {
  country: string | null; // null = follow the device
  providerIds: number[];
  includeFree: boolean;
  ratingSources: RatingSource[];
}

export const DEFAULT_PREFS: Prefs = { country: null, providerIds: [], includeFree: true, ratingSources: ['imdb', 'rt'] };

const PREFS = 'wtw.prefs.v1';
const WATCHLIST = 'wtw.watchlist.v1';
const HIDDEN = 'wtw.hidden.v1';

async function read<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}

async function readList<T>(key: string): Promise<T[]> {
  try {
    const raw = await AsyncStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function write(key: string, value: unknown) {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be unavailable (e.g. private browsing). The app still works for this session.
  }
}

export const loadPrefs = () => read<Prefs>(PREFS, DEFAULT_PREFS);
export const savePrefs = (p: Prefs) => write(PREFS, p);
export const loadWatchlist = () => readList<Title>(WATCHLIST);
export const saveWatchlist = (l: Title[]) => write(WATCHLIST, l);
export const loadHidden = () => readList<string>(HIDDEN);
export const saveHidden = (l: string[]) => write(HIDDEN, l);

export const titleKey = (t: Pick<Title, 'mediaType' | 'id'>) => `${t.mediaType}:${t.id}`;
