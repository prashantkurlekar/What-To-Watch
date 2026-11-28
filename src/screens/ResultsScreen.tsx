import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { LENGTHS, MOODS } from '../data';
import { colors, space } from '../theme';
import { discover, Title } from '../tmdb';
import { titleKey } from '../storage';
import { TitleCard } from '../components/TitleCard';
import { Button } from '../components/ui';
import type { Pick } from './PickerScreen';
import { getScores, passes, RatingSource, THRESHOLDS } from '../ratings';

const SHOW = 4;

function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

export function ResultsScreen({
  pick,
  region,
  providerIds,
  includeFree,
  sources,
  hidden,
  watchlist,
  onHide,
  onToggleSave,
  onBack,
}: {
  pick: Pick;
  region: string;
  providerIds: number[];
  includeFree: boolean;
  sources: RatingSource[];
  hidden: Set<string>;
  watchlist: Set<string>;
  onHide: (t: Title) => void;
  onToggleSave: (t: Title) => void;
  onBack: () => void;
}) {
  const [shown, setShown] = useState<Title[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const queue = useRef<Title[]>([]);
  const used = useRef(new Set<string>());
  const pages = useRef<{ next: number[]; total: number }>({ next: [], total: 1 });

  const mood = MOODS.find((m) => m.id === pick.moodId) ?? MOODS[0];
  const length = LENGTHS.find((l) => l.id === pick.lengthId) ?? LENGTHS[0];

  const fetchPage = useCallback(
    async (page: number) => {
      const { titles, totalPages } = await discover({
        type: pick.type,
        region,
        providerIds,
        includeFree,
        genres: pick.type === 'movie' ? mood.movie : mood.tv,
        maxRuntime: length.max?.(pick.type),
        minTmdb: pick.quality !== 'any' && sources.includes('tmdb') ? THRESHOLDS[pick.quality].tmdb : undefined,
        page,
      });
      if (pages.current.total === 1 && totalPages > 1) {
        // Visit the remaining pages in random order so repeat visits feel fresh.
        pages.current = { total: totalPages, next: shuffle(Array.from({ length: Math.min(totalPages, 10) - 1 }, (_, i) => i + 2)) };
      }
      const fresh = titles.filter((t) => !hidden.has(titleKey(t)) && !used.current.has(titleKey(t)));
      queue.current.push(...shuffle(fresh));
    },
    [pick.type, pick.quality, region, providerIds, includeFree, sources, mood, length, hidden],
  );

  // IMDb and Rotten Tomatoes can only be checked one title at a time, so filter as we go.
  const needsLookup = pick.quality !== 'any' && sources.some((x) => x !== 'tmdb');

  const take = useCallback(
    async (n: number): Promise<Title[]> => {
      const out: Title[] = [];
      let checked = 0;
      while (out.length < n) {
        if (!queue.current.length) {
          if (!pages.current.next.length) break;
          await fetchPage(pages.current.next.shift()!);
          continue;
        }
        if (!needsLookup) {
          out.push(...queue.current.splice(0, n - out.length));
          continue;
        }
        // Stop after checking a reasonable number so we don't burn the free OMDb quota.
        if (checked >= 60) break;
        const batch = queue.current.splice(0, Math.max(n - out.length, 4));
        checked += batch.length;
        const scores = await Promise.all(batch.map(getScores));
        batch.forEach((t, i) => {
          if (passes(scores[i], sources, pick.quality as 'good' | 'great')) out.push(t);
          else used.current.add(titleKey(t));
        });
      }
      const result = out.slice(0, n);
      queue.current.unshift(...out.slice(n));
      result.forEach((t) => used.current.add(titleKey(t)));
      return result;
    },
    [fetchPage, needsLookup, sources, pick.quality],
  );

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        await fetchPage(1);
        const first = await take(SHOW);
        if (live) setShown(first);
      } catch (e) {
        if (live) setError(e instanceof Error ? e.message : String(e));
      } finally {
        if (live) setLoading(false);
      }
    })();
    return () => {
      live = false;
    };
    // Only run once per visit to this screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const replace = async (t: Title) => {
    const [next] = await take(1).catch(() => [] as Title[]);
    setShown((list) => {
      const i = list.findIndex((x) => titleKey(x) === titleKey(t));
      const copy = [...list];
      if (next) copy.splice(i, 1, next);
      else copy.splice(i, 1);
      return copy;
    });
  };

  const reshuffle = async () => {
    setLoading(true);
    setShown(await take(SHOW).catch(() => []));
    setLoading(false);
  };

  const summary = [pick.quality === 'any' ? null : pick.quality === 'good' ? 'well rated' : 'highly rated', mood.id === 'any' ? null : mood.label.toLowerCase(), pick.type === 'movie' ? 'movies' : 'TV series', length.id === 'any' ? null : length.label(pick.type).toLowerCase()]
    .filter(Boolean)
    .join(', ');

  return (
    <ScrollView contentContainerStyle={{ padding: space(4), paddingBottom: space(10) }}>
      <Button label="‹  Change my picks" kind="ghost" onPress={onBack} style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} />
      <Text style={{ color: colors.text, fontSize: 24, fontWeight: '800' }}>Try one of these</Text>
      <Text style={{ color: colors.muted, fontSize: 14, marginBottom: space(4) }}>{summary}</Text>

      {loading ? (
        <ActivityIndicator color={colors.accent} style={{ marginTop: space(10) }} />
      ) : error ? (
        <Text style={{ color: colors.danger }}>Couldn't load suggestions: {error}</Text>
      ) : shown.length === 0 ? (
        <View style={{ gap: space(3) }}>
          <Text style={{ color: colors.text, fontSize: 16 }}>We ran out of ideas for these picks.</Text>
          <Text style={{ color: colors.muted }}>Try another mood or length, lower the rating bar, or add more services.</Text>
          <Button label="Change my picks" onPress={onBack} />
        </View>
      ) : (
        <>
          {shown.map((t) => {
            const saved = watchlist.has(titleKey(t));
            return (
              <TitleCard
                key={titleKey(t)}
                title={t}
                region={region}
                myProviders={providerIds}
                sources={sources}
                actions={
                  <>
                    <Button label="Not this" kind="secondary" onPress={() => replace(t)} style={{ flex: 1 }} />
                    <Button
                      label="Seen it"
                      kind="secondary"
                      onPress={() => {
                        onHide(t);
                        replace(t);
                      }}
                      style={{ flex: 1 }}
                    />
                    <Button label={saved ? '✓ Saved' : '+ Save'} kind={saved ? 'secondary' : 'primary'} onPress={() => onToggleSave(t)} style={{ flex: 1 }} />
                  </>
                }
              />
            );
          })}
          <Button label="Show me different ones" kind="secondary" onPress={reshuffle} />
        </>
      )}
    </ScrollView>
  );
}
