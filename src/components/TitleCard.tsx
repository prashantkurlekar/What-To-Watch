import { useEffect, useState } from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, space } from '../theme';
import { imageUrl, Provider, Title, WhereToWatch, whereToWatch } from '../tmdb';
import { ProviderLogo } from './ui';
import { formatScore, getScores, RatingSource, Scores } from '../ratings';

const SCORE_STYLE: Record<RatingSource, { label: string; bg: string; fg: string }> = {
  tmdb: { label: 'TMDB', bg: '#0D253F', fg: '#90CEA1' },
  imdb: { label: 'IMDb', bg: '#F5C518', fg: '#000000' },
  rt: { label: '🍅', bg: '#3A1410', fg: '#FF8A7A' },
};

function ScoreRow({ scores, sources }: { scores: Scores | null; sources: RatingSource[] }) {
  if (!scores) return <Text style={s.meta}>Loading ratings…</Text>;
  const shown = sources.filter((src) => scores[src] != null);
  if (!shown.length) return <Text style={s.meta}>No ratings yet</Text>;
  return (
    <View style={s.scores}>
      {shown.map((src) => (
        <View key={src} style={[s.score, { backgroundColor: SCORE_STYLE[src].bg }]} accessibilityLabel={`${src} rating ${formatScore(src, scores[src]!)}`}>
          <Text style={[s.scoreLabel, { color: SCORE_STYLE[src].fg }]}>{SCORE_STYLE[src].label}</Text>
          <Text style={[s.scoreValue, { color: SCORE_STYLE[src].fg }]}>{formatScore(src, scores[src]!)}</Text>
        </View>
      ))}
    </View>
  );
}

function ProviderRow({ label, list, highlight }: { label: string; list: Provider[]; highlight?: Set<number> }) {
  if (!list.length) return null;
  const sorted = highlight ? [...list].sort((a, b) => Number(highlight.has(b.provider_id)) - Number(highlight.has(a.provider_id))) : list;
  return (
    <View style={s.provRow}>
      <Text style={s.provLabel}>{label}</Text>
      <View style={s.logos}>
        {sorted.slice(0, 6).map((p) => (
          <View key={p.provider_id} style={highlight?.has(p.provider_id) ? s.mine : undefined}>
            <ProviderLogo p={p} />
          </View>
        ))}
      </View>
    </View>
  );
}

export function TitleCard({
  title,
  region,
  myProviders,
  sources,
  actions,
}: {
  title: Title;
  region: string;
  myProviders: number[];
  sources: RatingSource[];
  actions: React.ReactNode;
}) {
  const [scores, setScores] = useState<Scores | null>(null);
  const [where, setWhere] = useState<WhereToWatch | null>(null);
  const [expanded, setExpanded] = useState(false);
  const mine = new Set(myProviders);

  useEffect(() => {
    let live = true;
    setScores(null);
    getScores(title).then((sc) => live && setScores(sc));
    return () => {
      live = false;
    };
  }, [title]);

  useEffect(() => {
    let live = true;
    setWhere(null);
    whereToWatch(title.mediaType, title.id, region)
      .then((w) => live && setWhere(w))
      .catch(() => live && setWhere({ subscription: [], free: [], rent: [] }));
    return () => {
      live = false;
    };
  }, [title.id, title.mediaType, region]);

  const onMine = where?.subscription.filter((p) => mine.has(p.provider_id)) ?? [];
  const poster = imageUrl(title.posterPath, 'w342');

  return (
    <View style={s.card}>
      <View style={s.top}>
        {poster ? <Image source={{ uri: poster }} style={s.poster} accessibilityLabel={`${title.name} poster`} /> : <View style={s.poster} />}
        <View style={s.info}>
          <Text style={s.name} numberOfLines={2}>
            {title.name}
          </Text>
          <Text style={s.meta}>
            {[title.year, title.mediaType === 'movie' ? 'Movie' : 'TV series'].filter(Boolean).join(' · ')}
          </Text>
          <ScoreRow scores={scores} sources={sources} />
          {onMine.length ? <Text style={s.badge}>On your {onMine.map((p) => p.provider_name).join(', ')}</Text> : null}
          {!onMine.length && where?.free.length ? <Text style={[s.badge, { color: colors.good }]}>Free to watch</Text> : null}
          <Pressable onPress={() => setExpanded((e) => !e)}>
            <Text style={s.overview} numberOfLines={expanded ? undefined : 4}>
              {title.overview || 'No description yet.'}
            </Text>
          </Pressable>
        </View>
      </View>

      <View style={s.where}>
        {!where ? (
          <Text style={s.meta}>Checking where to watch…</Text>
        ) : where.subscription.length + where.free.length + where.rent.length === 0 ? (
          <Text style={s.meta}>Not streaming in this country right now.</Text>
        ) : (
          <>
            <ProviderRow label="Stream" list={where.subscription} highlight={mine} />
            <ProviderRow label="Free" list={where.free} />
            <ProviderRow label="Rent" list={where.rent} />
            {where.link ? (
              <Pressable onPress={() => Linking.openURL(where.link!)}>
                <Text style={s.link}>See all options ›</Text>
              </Pressable>
            ) : null}
          </>
        )}
      </View>

      <View style={s.actions}>{actions}</View>
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space(4),
    marginBottom: space(4),
  },
  top: { flexDirection: 'row', gap: space(4) },
  poster: { width: 110, height: 165, borderRadius: radius.md, backgroundColor: colors.surfaceHigh },
  info: { flex: 1, gap: space(1) },
  name: { color: colors.text, fontSize: 19, fontWeight: '700' },
  meta: { color: colors.muted, fontSize: 13 },
  scores: { flexDirection: 'row', gap: space(1.5), flexWrap: 'wrap', marginVertical: space(0.5) },
  score: { flexDirection: 'row', alignItems: 'center', gap: space(1), borderRadius: 6, paddingHorizontal: space(1.5), paddingVertical: 2 },
  scoreLabel: { fontSize: 11, fontWeight: '800' },
  scoreValue: { fontSize: 13, fontWeight: '700' },
  badge: { color: colors.accent, fontSize: 13, fontWeight: '600' },
  overview: { color: colors.text, opacity: 0.85, fontSize: 14, lineHeight: 20, marginTop: space(1) },
  where: { marginTop: space(4), gap: space(2) },
  provRow: { flexDirection: 'row', alignItems: 'center', gap: space(3) },
  provLabel: { color: colors.muted, fontSize: 13, width: 48 },
  logos: { flexDirection: 'row', gap: space(2), flexWrap: 'wrap', flex: 1 },
  mine: { borderRadius: 9, borderWidth: 2, borderColor: colors.accent, margin: -2 },
  link: { color: colors.accent, fontSize: 14, marginTop: space(1) },
  actions: { flexDirection: 'row', gap: space(2), marginTop: space(4) },
});
