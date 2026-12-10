import {
  type ComponentType,
  type ReactNode,
  Suspense,
  lazy,
  useEffect,
  useLayoutEffect,
  useRef
} from 'react';
import type React from 'react';
import {
  isGalleryEnabled,
  isMdGalleryMode,
  isTileGalleryMode
} from './app-mode';
import { PwaUpdatePrompt } from './pwa/PwaUpdatePrompt';
import { MainScreen } from './screen/MainScreen';
import { SharedHandLoader } from './share-link/SharedHandLoader';
import { SharedHandUiProvider } from './share-link/SharedHandUiContext';
import { AppStateProvider, useAppState } from './state';
import { useTileTheme } from './theme';
import { TileThemeContext, prefetchDarkTiles } from './tile';

const SettingsScreen = lazy(() => import('./screen/SettingsScreen'));
const ScoringTableScreen = lazy(() => import('./screen/ScoringTableScreen'));
const LicenseScreen = lazy(() => import('./screen/LicenseScreen'));
const HelpScreen = lazy(() => import('./screen/HelpScreen'));
const EngineScreen = lazy(() => import('./screen/EngineScreen'));

let DevTileGallery: ComponentType | null = null;
let DevMdGallery: ComponentType | null = null;

if (import.meta.env.DEV) {
  DevTileGallery = lazy(() => import('./tile/TileGallery'));
  DevMdGallery = lazy(() => import('./md/MdGallery'));
}

function TileThemeProvider(props: { children: ReactNode }): React.JSX.Element {
  const { resolved } = useTileTheme();

  useEffect(() => {
    if (resolved !== 'dark') return;
    const run = (): void => {
      prefetchDarkTiles();
    };
    run();
    const sw =
      typeof navigator !== 'undefined' ? navigator.serviceWorker : null;
    sw?.addEventListener('controllerchange', run);
    window.addEventListener('online', run);
    return () => {
      sw?.removeEventListener('controllerchange', run);
      window.removeEventListener('online', run);
    };
  }, [resolved]);

  return (
    <TileThemeContext.Provider value={resolved}>
      {props.children}
    </TileThemeContext.Provider>
  );
}

export function AppContent(): React.JSX.Element {
  const { screen } = useAppState();
  const prevScreen = useRef(screen);
  useLayoutEffect(() => {
    if (prevScreen.current === screen) return;
    prevScreen.current = screen;
    window.scrollTo(0, 0);
  }, [screen]);
  // 画面ごとに Suspense を作り直す(Issue #146)。key がないと同じ Suspense が画面をまたいで再利用され、
  // 未読込の画面へ切り替えたとき前の画面がアンマウントされずに非表示のまま残る。
  // 戻しても再マウントされず useEffect が再実行されない。計算画面の Worker の破棄も遅れる
  if (screen === 'settings') {
    return (
      <Suspense key={screen} fallback={null}>
        <SettingsScreen />
      </Suspense>
    );
  }
  if (screen === 'scoring-table') {
    return (
      <Suspense key={screen} fallback={null}>
        <ScoringTableScreen />
      </Suspense>
    );
  }
  if (screen === 'license') {
    return (
      <Suspense key={screen} fallback={null}>
        <LicenseScreen />
      </Suspense>
    );
  }
  if (screen === 'help') {
    return (
      <Suspense key={screen} fallback={null}>
        <HelpScreen />
      </Suspense>
    );
  }
  if (screen === 'engine') {
    return (
      <Suspense key={screen} fallback={null}>
        <EngineScreen />
      </Suspense>
    );
  }
  return <MainScreen />;
}

export const App = (): React.JSX.Element => {
  if (import.meta.env.DEV && isGalleryEnabled(import.meta.env.DEV)) {
    if (isTileGalleryMode(window.location.search) && DevTileGallery) {
      return (
        <Suspense fallback={null}>
          <DevTileGallery />
        </Suspense>
      );
    }
    if (isMdGalleryMode(window.location.search) && DevMdGallery) {
      return (
        <Suspense fallback={null}>
          <DevMdGallery />
        </Suspense>
      );
    }
  }

  return (
    <TileThemeProvider>
      <AppStateProvider>
        <SharedHandUiProvider>
          <AppContent />
          <PwaUpdatePrompt />
          <SharedHandLoader />
        </SharedHandUiProvider>
      </AppStateProvider>
    </TileThemeProvider>
  );
};
