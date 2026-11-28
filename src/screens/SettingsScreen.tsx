import { useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { colors, radius, space } from '../theme';
import type { Country, Provider } from '../tmdb';
import { Chip, ProviderLogo, Section, styles as ui } from '../components/ui';
import { hasOmdb, RatingSource, SOURCE_LABEL } from '../ratings';

export function SettingsScreen({
  countries,
  country,
  deviceCountry,
  onCountry,
  providers,
  selected,
  onToggleProvider,
  includeFree,
  onIncludeFree,
  onClearHidden,
  hiddenCount,
  sources,
  onToggleSource,
}: {
  countries: Country[];
  country: string;
  deviceCountry: string;
  onCountry: (code: string | null) => void;
  providers: Provider[];
  selected: number[];
  onToggleProvider: (id: number) => void;
  includeFree: boolean;
  onIncludeFree: (v: boolean) => void;
  onClearHidden: () => void;
  hiddenCount: number;
  sources: RatingSource[];
  onToggleSource: (s: RatingSource) => void;
}) {
  const [q, setQ] = useState('');
  const [countryOpen, setCountryOpen] = useState(false);
  const [cq, setCq] = useState('');
  const [showAll, setShowAll] = useState(false);
  const sel = new Set(selected);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = term ? providers.filter((p) => p.provider_name.toLowerCase().includes(term)) : providers;
    return term || showAll ? list : list.slice(0, 30);
  }, [q, providers, showAll]);

  const countryName = (code: string) => countries.find((c) => c.iso_3166_1 === code)?.english_name ?? code;
  const cFiltered = countries.filter((c) => c.english_name.toLowerCase().includes(cq.trim().toLowerCase()));

  return (
    <ScrollView contentContainerStyle={{ padding: space(4), paddingBottom: space(10) }} keyboardShouldPersistTaps="handled">
      <Text style={{ color: colors.text, fontSize: 28, fontWeight: '800', marginBottom: space(6) }}>Settings</Text>

      <Section title="Country" hint={`What's streaming depends on where you are. Your device says ${countryName(deviceCountry)}.`}>
        <Pressable style={s.row} onPress={() => setCountryOpen((o) => !o)} accessibilityRole="button">
          <Text style={s.rowText}>{countryName(country)}</Text>
          <Text style={{ color: colors.accent }}>{countryOpen ? 'Done' : 'Change'}</Text>
        </Pressable>
        {countryOpen ? (
          <View style={{ marginTop: space(2) }}>
            <TextInput placeholder="Search countries" placeholderTextColor={colors.muted} value={cq} onChangeText={setCq} style={s.input} />
            <View style={[ui.wrap, { marginTop: space(2) }]}>
              <Chip
                label={`📍 Use my device (${countryName(deviceCountry)})`}
                selected={country === deviceCountry}
                onPress={() => {
                  onCountry(null);
                  setCountryOpen(false);
                }}
              />
              {cFiltered.slice(0, cq ? 40 : 24).map((c) => (
                <Chip
                  key={c.iso_3166_1}
                  label={c.english_name}
                  selected={c.iso_3166_1 === country}
                  onPress={() => {
                    onCountry(c.iso_3166_1);
                    setCountryOpen(false);
                  }}
                />
              ))}
            </View>
          </View>
        ) : null}
      </Section>

      <Section
        title="Ratings"
        hint={
          hasOmdb()
            ? 'Pick one or more. They show on every suggestion, and “Good” or “Great” must pass all of them.'
            : 'IMDb and Rotten Tomatoes need a free OMDb key (see the README). Until then, TMDB ratings are used.'
        }
      >
        <View style={ui.wrap}>
          {(['imdb', 'rt', 'tmdb'] as RatingSource[]).map((src) => {
            const disabled = src !== 'tmdb' && !hasOmdb();
            return (
              <Chip
                key={src}
                label={`${src === 'rt' ? '🍅 ' : ''}${SOURCE_LABEL[src]}${disabled ? ' (needs key)' : ''}`}
                selected={sources.includes(src)}
                onPress={disabled ? undefined : () => onToggleSource(src)}
              />
            );
          })}
        </View>
      </Section>

      <Section title="Free services" hint="Include titles you can watch for free, with or without ads.">
        <View style={s.row}>
          <Text style={s.rowText}>Include free services</Text>
          <Switch value={includeFree} onValueChange={onIncludeFree} trackColor={{ true: colors.accent }} />
        </View>
      </Section>

      <Section title="Services you subscribe to" hint={`${selected.length} selected. Most popular in ${countryName(country)} first.`}>
        <TextInput placeholder="Search services" placeholderTextColor={colors.muted} value={q} onChangeText={setQ} style={s.input} />
        <View style={[ui.wrap, { marginTop: space(3) }]}>
          {filtered.map((p) => (
            <Chip
              key={p.provider_id}
              label={p.provider_name}
              selected={sel.has(p.provider_id)}
              onPress={() => onToggleProvider(p.provider_id)}
              icon={<ProviderLogo p={p} size={20} />}
            />
          ))}
        </View>
        {!q && !showAll && providers.length > 30 ? (
          <Pressable onPress={() => setShowAll(true)}>
            <Text style={{ color: colors.accent, marginTop: space(3) }}>Show all {providers.length} services</Text>
          </Pressable>
        ) : null}
      </Section>

      {hiddenCount > 0 ? (
        <Section title="Hidden titles" hint={`${hiddenCount} titles you marked as seen won't be suggested again.`}>
          <Pressable onPress={onClearHidden}>
            <Text style={{ color: colors.accent }}>Show them again</Text>
          </Pressable>
        </Section>
      ) : null}

      <Section title="About">
        <Text style={s.credit}>
          Movie and TV data from{' '}
          <Text style={{ color: colors.accent }} onPress={() => Linking.openURL('https://www.themoviedb.org')}>
            TMDB
          </Text>
          . Streaming availability by{' '}
          <Text style={{ color: colors.accent }} onPress={() => Linking.openURL('https://www.justwatch.com')}>
            JustWatch
          </Text>
          . IMDb and Rotten Tomatoes scores via{' '}
          <Text style={{ color: colors.accent }} onPress={() => Linking.openURL('https://www.omdbapi.com')}>
            OMDb
          </Text>
          . This product uses the TMDB API but is not endorsed or certified by TMDB.
        </Text>
      </Section>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space(4),
  },
  rowText: { color: colors.text, fontSize: 16 },
  input: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    padding: space(3),
    fontSize: 16,
  },
  credit: { color: colors.muted, fontSize: 14, lineHeight: 20 },
});
