import type { ExpoConfig } from 'expo/config';

// EXPO_BASE_URL is set by the GitHub Pages workflow, because the site lives under /<repo-name>/.
const config: ExpoConfig = {
  name: 'What To Watch',
  slug: 'what-to-watch',
  version: '0.1.0',
  orientation: 'default',
  icon: './assets/icon.png',
  userInterfaceStyle: 'dark',
  backgroundColor: '#0E0F13',
  ios: { supportsTablet: true, bundleIdentifier: 'com.whattowatch.app' },
  android: {
    package: 'com.whattowatch.app',
    adaptiveIcon: {
      backgroundColor: '#0E0F13',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
  },
  web: { favicon: './assets/favicon.png', name: 'What To Watch', backgroundColor: '#0E0F13', themeColor: '#0E0F13' },
  plugins: ['expo-localization'],
  experiments: process.env.EXPO_BASE_URL ? { baseUrl: process.env.EXPO_BASE_URL } : undefined,
};

export default config;
