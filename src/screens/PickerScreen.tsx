import { ScrollView, Text, View } from 'react-native';
import { LENGTHS, MOODS } from '../data';
import { colors, space } from '../theme';
import type { MediaType, Provider } from '../tmdb';
import { Button, Chip, ProviderLogo, Section, styles } from '../components/ui';

export interface Pick {
  type: MediaType;
  moodId: string;
  lengthId: string;
}

export function PickerScreen({
  pick,
  setPick,
  countryName,
  myProviders,
  includeFree,
  onEditServices,
  onFind,
}: {
  pick: Pick;
  setPick: (p: Pick) => void;
  countryName: string;
  myProviders: Provider[];
  includeFree: boolean;
  onEditServices: () => void;
  onFind: () => void;
}) {
  return (
    <ScrollView contentContainerStyle={{ padding: space(4), paddingBottom: space(10) }}>
      <Text style={{ color: colors.text, fontSize: 30, fontWeight: '800', marginBottom: space(1) }}>
        What should we watch?
      </Text>
      <Text style={{ color: colors.muted, fontSize: 15, marginBottom: space(6) }}>
        Pick a few things and we'll find something you can watch right now in {countryName}.
      </Text>

      <Section title="Movie or series?">
        <View style={styles.wrap}>
          <Chip label="🎬  Movie" selected={pick.type === 'movie'} onPress={() => setPick({ ...pick, type: 'movie' })} />
          <Chip label="📺  TV series" selected={pick.type === 'tv'} onPress={() => setPick({ ...pick, type: 'tv' })} />
        </View>
      </Section>

      <Section title="What's the mood?">
        <View style={styles.wrap}>
          {MOODS.map((m) => (
            <Chip
              key={m.id}
              label={`${m.emoji}  ${m.label}`}
              selected={pick.moodId === m.id}
              onPress={() => setPick({ ...pick, moodId: m.id })}
            />
          ))}
        </View>
      </Section>

      <Section title="How long?">
        <View style={styles.wrap}>
          {LENGTHS.map((l) => (
            <Chip
              key={l.id}
              label={l.label(pick.type)}
              selected={pick.lengthId === l.id}
              onPress={() => setPick({ ...pick, lengthId: l.id })}
            />
          ))}
        </View>
      </Section>

      <Section
        title="Your services"
        hint={
          myProviders.length
            ? includeFree
              ? 'Plus free services like Tubi and Pluto TV.'
              : 'Only these services.'
            : includeFree
              ? "You haven't picked any yet, so we'll show free services only."
              : 'Pick at least one service, or turn free services back on.'
        }
      >
        <View style={[styles.wrap, { alignItems: 'center' }]}>
          {myProviders.slice(0, 10).map((p) => (
            <ProviderLogo key={p.provider_id} p={p} size={36} />
          ))}
          <Button label={myProviders.length ? 'Edit' : 'Pick my services'} kind="secondary" onPress={onEditServices} />
        </View>
      </Section>

      <Button label="Find something to watch" onPress={onFind} disabled={!myProviders.length && !includeFree} />
    </ScrollView>
  );
}
