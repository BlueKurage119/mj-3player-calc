import { useSyncExternalStore } from 'react';
import {
  type AppSettingsStorage,
  type TileTheme,
  type TileThemePreference,
  loadAppSettings,
  resolveTileTheme,
  updateAppSettings
} from './theme-config';
import { useTheme } from './use-theme';

export interface TileThemeState {
  preference: TileThemePreference;
  resolved: TileTheme;
}

export interface TileThemeStore {
  subscribe(onStoreChange: () => void): () => void;
  getPreference(): TileThemePreference;
  setPreference(pref: TileThemePreference): void;
}

export function createTileThemeStore(
  storage?: AppSettingsStorage | null
): TileThemeStore {
  let preference: TileThemePreference = loadAppSettings(storage).tileTheme;
  const listeners = new Set<() => void>();

  return {
    subscribe(onStoreChange: () => void): () => void {
      listeners.add(onStoreChange);
      return () => {
        listeners.delete(onStoreChange);
      };
    },
    getPreference(): TileThemePreference {
      return preference;
    },
    setPreference(pref: TileThemePreference): void {
      preference = pref;
      updateAppSettings({ tileTheme: pref }, storage);
      for (const listener of listeners) {
        listener();
      }
    }
  };
}

let defaultStore: TileThemeStore | null = null;

function getDefaultStore(): TileThemeStore {
  if (!defaultStore) {
    defaultStore = createTileThemeStore();
  }
  return defaultStore;
}

export function useTileTheme(): TileThemeState & {
  setPreference: (p: TileThemePreference) => void;
} {
  const store = getDefaultStore();
  const preference = useSyncExternalStore(
    store.subscribe,
    store.getPreference,
    store.getPreference
  );
  const { resolved: appResolved } = useTheme();
  return {
    preference,
    resolved: resolveTileTheme(preference, appResolved),
    setPreference: store.setPreference
  };
}
