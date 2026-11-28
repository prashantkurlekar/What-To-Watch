import { ScrollView, Text } from 'react-native';
import { colors, space } from '../theme';
import type { Title } from '../tmdb';
import { TitleCard } from '../components/TitleCard';
import { Button } from '../components/ui';
import type { RatingSource } from '../ratings';

export function WatchlistScreen({
  list,
  region,
  providerIds,
  sources,
  onRemove,
  onWatched,
}: {
  list: Title[];
  region: string;
  providerIds: number[];
  sources: RatingSource[];
  onRemove: (t: Title) => void;
  onWatched: (t: Title) => void;
}) {
  return (
    <ScrollView contentContainerStyle={{ padding: space(4), paddingBottom: space(10) }}>
      <Text style={{ color: colors.text, fontSize: 28, fontWeight: '800', marginBottom: space(1) }}>Watchlist</Text>
      <Text style={{ color: colors.muted, fontSize: 14, marginBottom: space(4) }}>
        Saved on this device only.
      </Text>
      {list.length === 0 ? (
        <Text style={{ color: colors.muted, fontSize: 16 }}>Nothing saved yet. Tap “+ Save” on a suggestion to keep it here.</Text>
      ) : (
        list.map((t) => (
          <TitleCard
            key={`${t.mediaType}:${t.id}`}
            title={t}
            region={region}
            myProviders={providerIds}
            sources={sources}
            actions={
              <>
                <Button label="Watched it" kind="primary" onPress={() => onWatched(t)} style={{ flex: 1 }} />
                <Button label="Remove" kind="secondary" onPress={() => onRemove(t)} style={{ flex: 1 }} />
              </>
            }
          />
        ))
      )}
    </ScrollView>
  );
}
