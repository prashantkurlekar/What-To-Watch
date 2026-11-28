import type { MediaType } from './tmdb';

// TMDB genre ids differ between movies and TV, so each mood lists both.
export interface Mood {
  id: string;
  label: string;
  emoji: string;
  movie: number[];
  tv: number[];
}

export const MOODS: Mood[] = [
  { id: 'any', label: 'Surprise me', emoji: '🎲', movie: [], tv: [] },
  { id: 'laugh', label: 'Make me laugh', emoji: '😂', movie: [35], tv: [35] },
  { id: 'feelgood', label: 'Feel good', emoji: '☀️', movie: [10751, 10749, 16], tv: [10751, 16] },
  { id: 'edge', label: 'Edge of my seat', emoji: '😬', movie: [53, 28], tv: [10759, 80] },
  { id: 'mind', label: 'Mind-bending', emoji: '🌀', movie: [878, 9648], tv: [10765, 9648] },
  { id: 'scary', label: 'Something scary', emoji: '👻', movie: [27], tv: [9648] },
  { id: 'cry', label: 'A good cry', emoji: '🥲', movie: [18, 10749], tv: [18] },
  { id: 'real', label: 'Real stories', emoji: '🌍', movie: [99, 36], tv: [99, 10764] },
  { id: 'crime', label: 'Crime & mystery', emoji: '🕵️', movie: [80, 9648], tv: [80, 9648] },
];

export interface Length {
  id: string;
  label: (type: MediaType) => string;
  max?: (type: MediaType) => number;
}

export const LENGTHS: Length[] = [
  { id: 'any', label: () => 'Any length' },
  {
    id: 'short',
    label: (t) => (t === 'movie' ? 'Under 1h 40m' : 'Episodes under 30m'),
    max: (t) => (t === 'movie' ? 100 : 30),
  },
  {
    id: 'medium',
    label: (t) => (t === 'movie' ? 'Under 2h' : 'Episodes under 1h'),
    max: (t) => (t === 'movie' ? 120 : 60),
  },
];
