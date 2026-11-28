import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { LENGTHS, MOODS } from '../data';
import { colors, space } from '../theme';
import { discover, Title } from '../tmdb';
import { titleKey } from '../storage';
import { TitleCard } from '../components/TitleCard';
import { Button } from '../components/ui';
import type { Pick } from './PickerScreen';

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
        page,
      });
      if (pages.current.total === 1 && totalPages > 1) {
        // Visit the remaining pages in random order so repeat visits feel fresh.
        pages.current = { total: totalPages, next: shuffle(Array.from({ length: Math.min(totalPages, 10) - 1 }, (_, i) => i + 2)) };
      }
      const fresh = titles.filter((t) => !hidden.has(titleKey(t)) && !used.current.has(titleKey(t)));
      queue.current.push(...shuffle(fresh));
    },
    [pick.type, region, providerIds, includeFree, mood, length, hidden],
  );

  const take = useCallback(
    async (n: number): Promise<Title[]> => {
      while (queue.current.length < n && pages.current.next.length) {
        await fetchPage(pages.current.next.shift()!);
      }
      const out = queue.current.splice(0, n);
      out.forEach((t) => used.current.add(titleKey(t)));
      return out;
    },
    [fetchPage],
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

  const summary = [mood.id === 'any' ? null : mood.label, pick.type === 'movie' ? 'movies' : 'TV series', length.id === 'any' ? null : length.label(pick.type).toLowerCase()]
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
          <Text style={{ color: colors.muted }}>Try another mood or length, or add more services.</Text>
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
