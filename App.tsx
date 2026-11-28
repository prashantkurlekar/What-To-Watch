import { StatusBar } from 'expo-status-bar';
import { getLocales } from 'expo-localization';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { colors, space } from './src/theme';
import { Country, getCountries, getProviders, hasKey, Provider, Title } from './src/tmdb';
import {
  DEFAULT_PREFS,
  loadHidden,
  loadPrefs,
  loadWatchlist,
  Prefs,
  saveHidden,
  savePrefs,
  saveWatchlist,
  titleKey,
} from './src/storage';
import { Pick, PickerScreen } from './src/screens/PickerScreen';
import { hasOmdb, RatingSource } from './src/ratings';
import { ResultsScreen } from './src/screens/ResultsScreen';
import { WatchlistScreen } from './src/screens/WatchlistScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';

type Tab = 'pick' | 'results' | 'watchlist' | 'settings';

const deviceCountry = (getLocales()[0]?.regionCode ?? 'US').toUpperCase();

export default function App() {
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<Tab>('pick');
  const [prefs, setPrefsState] = useState<Prefs>(DEFAULT_PREFS);
  const [watchlist, setWatchlistState] = useState<Title[]>([]);
  const [hidden, setHiddenState] = useState<string[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [pick, setPick] = useState<Pick>({ type: 'movie', moodId: 'any', lengthId: 'any', quality: 'any' });
  const [searchId, setSearchId] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);

  const region = prefs.country ?? deviceCountry;
  // Without an OMDb key only TMDB ratings are available.
  const usable = prefs.ratingSources.filter((x) => x === 'tmdb' || hasOmdb());
  const sources: RatingSource[] = usable.length ? usable : ['tmdb'];

  useEffect(() => {
    Promise.all([loadPrefs(), loadWatchlist(), loadHidden()]).then(([p, w, h]) => {
      setPrefsState(p);
      setWatchlistState(w);
      setHiddenState(h);
      setReady(true);
    });
    if (hasKey()) getCountries().then(setCountries).catch((e) => setLoadError(String(e)));
  }, []);

  useEffect(() => {
    if (!hasKey()) return;
    // Merge movie and TV providers so one list covers both.
    Promise.all([getProviders('movie', region), getProviders('tv', region)])
      .then(([m, t]) => {
        const byId = new Map<number, Provider>();
        for (const p of [...m, ...t]) {
          const prev = byId.get(p.provider_id);
          if (!prev || (p.display_priority ?? 999) < (prev.display_priority ?? 999)) byId.set(p.provider_id, p);
        }
        setProviders([...byId.values()].sort((a, b) => (a.display_priority ?? 999) - (b.display_priority ?? 999)));
      })
      .catch((e) => setLoadError(String(e)));
  }, [region]);

  const setPrefs = (p: Prefs) => {
    setPrefsState(p);
    savePrefs(p);
  };
  const setWatchlist = (l: Title[]) => {
    setWatchlistState(l);
    saveWatchlist(l);
  };
  const setHidden = (l: string[]) => {
    setHiddenState(l);
    saveHidden(l);
  };

  const hiddenSet = useMemo(() => new Set(hidden), [hidden]);
  const savedSet = useMemo(() => new Set(watchlist.map(titleKey)), [watchlist]);
  const myProviders = providers.filter((p) => prefs.providerIds.includes(p.provider_id));
  const countryName = countries.find((c) => c.iso_3166_1 === region)?.english_name ?? region;

  const toggleSave = (t: Title) =>
    savedSet.has(titleKey(t)) ? setWatchlist(watchlist.filter((x) => titleKey(x) !== titleKey(t))) : setWatchlist([t, ...watchlist]);
  const hide = (t: Title) => setHidden([...hidden, titleKey(t)]);

  let body: React.ReactNode;
  if (!hasKey()) {
    body = (
      <View style={{ padding: space(6) }}>
        <Text style={st.h1}>Almost there</Text>
        <Text style={st.p}>
          Add your TMDB API key to a file called .env as EXPO_PUBLIC_TMDB_API_KEY=your_key, then restart the app. See the README.
        </Text>
      </View>
    );
  } else if (!ready) {
    body = null;
  } else if (tab === 'results') {
    body = (
      <ResultsScreen
        key={searchId}
        pick={pick}
        region={region}
        providerIds={prefs.providerIds}
        includeFree={prefs.includeFree}
        sources={sources}
        hidden={hiddenSet}
        watchlist={savedSet}
        onHide={hide}
        onToggleSave={toggleSave}
        onBack={() => setTab('pick')}
      />
    );
  } else if (tab === 'watchlist') {
    body = (
      <WatchlistScreen
        list={watchlist}
        region={region}
        providerIds={prefs.providerIds}
        sources={sources}
        onRemove={toggleSave}
        onWatched={(t) => {
          hide(t);
          toggleSave(t);
        }}
      />
    );
  } else if (tab === 'settings') {
    body = (
      <SettingsScreen
        countries={countries}
        country={region}
        deviceCountry={deviceCountry}
        onCountry={(c) => setPrefs({ ...prefs, country: c })}
        providers={providers}
        selected={prefs.providerIds}
        onToggleProvider={(id) =>
          setPrefs({
            ...prefs,
            providerIds: prefs.providerIds.includes(id) ? prefs.providerIds.filter((x) => x !== id) : [...prefs.providerIds, id],
          })
        }
        includeFree={prefs.includeFree}
        onIncludeFree={(v) => setPrefs({ ...prefs, includeFree: v })}
        hiddenCount={hidden.length}
        onClearHidden={() => setHidden([])}
        sources={sources}
        onToggleSource={(src) => {
          const next = sources.includes(src) ? sources.filter((x) => x !== src) : [...sources, src];
          setPrefs({ ...prefs, ratingSources: next.length ? next : sources });
        }}
      />
    );
  } else {
    body = (
      <PickerScreen
        pick={pick}
        setPick={setPick}
        countryName={countryName}
        myProviders={myProviders}
        includeFree={prefs.includeFree}
        sources={sources}
        onEditServices={() => setTab('settings')}
        onFind={() => {
          setSearchId((n) => n + 1);
          setTab('results');
        }}
      />
    );
  }

  const tabs: { id: Tab; label: string; icon: string }[] = [
    { id: 'pick', label: 'Discover', icon: '✨' },
    { id: 'watchlist', label: `Watchlist${watchlist.length ? ` (${watchlist.length})` : ''}`, icon: '🔖' },
    { id: 'settings', label: 'Settings', icon: '⚙️' },
  ];

  return (
    <SafeAreaProvider>
      <SafeAreaView style={st.root} edges={['top', 'left', 'right']}>
        <StatusBar style="light" />
        <View style={st.content}>
          <View style={st.inner}>{body}</View>
          {loadError ? <Text style={st.error}>Couldn't reach TMDB. Check your connection. ({loadError})</Text> : null}
        </View>
        <SafeAreaView edges={['bottom']} style={st.tabbar}>
          <View style={st.tabs}>
            {tabs.map((t) => {
              const on = t.id === tab || (t.id === 'pick' && tab === 'results');
              return (
                <Pressable key={t.id} onPress={() => setTab(t.id)} style={st.tab} accessibilityRole="tab" accessibilityState={{ selected: on }}>
                  <Text style={{ fontSize: 18 }}>{t.icon}</Text>
                  <Text style={[st.tabText, on && { color: colors.accent }]}>{t.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </SafeAreaView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { flex: 1, alignItems: 'center' },
  inner: { flex: 1, width: '100%', maxWidth: 720 },
  tabbar: { backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border },
  tabs: { flexDirection: 'row', maxWidth: 720, width: '100%', alignSelf: 'center' },
  tab: { flex: 1, alignItems: 'center', paddingVertical: space(2.5), gap: 2 },
  tabText: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  h1: { color: colors.text, fontSize: 26, fontWeight: '800', marginBottom: space(3) },
  p: { color: colors.muted, fontSize: 16, lineHeight: 22 },
  error: { color: colors.danger, padding: space(3), fontSize: 13 },
});
