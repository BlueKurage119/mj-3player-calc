import { useSyncExternalStore } from 'react';
import type React from 'react';
import { ConnectedButtonGroup } from '../expressive/ConnectedButtonGroup';
import { Switch } from '../md';
import {
  type ThemePreference,
  type TileThemePreference,
  useTheme,
  useTileTheme
} from '../theme';
import {
  DEFAULT_APP_SETTINGS,
  loadAppSettings,
  subscribeAppSettings,
  updateAppSettings
} from '../theme/theme-config';

const THEME_OPTIONS: readonly { value: ThemePreference; label: string }[] = [
  { value: 'auto', label: '自動' },
  { value: 'light', label: 'ライト' },
  { value: 'dark', label: 'ダーク' }
];

const TILE_THEME_OPTIONS: readonly {
  value: TileThemePreference;
  label: string;
}[] = [
  { value: 'auto', label: '自動' },
  { value: 'light', label: '明' },
  { value: 'dark', label: '暗' }
];

export function ThemeSection(): React.JSX.Element {
  const { preference, setPreference } = useTheme();
  const { preference: tilePreference, setPreference: setTilePreference } =
    useTileTheme();
  const smartMeldInput = useSyncExternalStore(
    subscribeAppSettings,
    () => loadAppSettings().smartMeldInput,
    () => DEFAULT_APP_SETTINGS.smartMeldInput
  );

  return (
    <section className="settings-section">
      <h2 className="settings-section__title">テーマ</h2>
      <div className="settings-theme-row">
        <ConnectedButtonGroup<ThemePreference>
          label="テーマ"
          options={THEME_OPTIONS}
          value={preference}
          onValueChange={setPreference}
        />
      </div>
      <h2 className="settings-section__title">牌</h2>
      <div className="settings-theme-row">
        <ConnectedButtonGroup<TileThemePreference>
          label="牌のテーマ"
          options={TILE_THEME_OPTIONS}
          value={tilePreference}
          onValueChange={setTilePreference}
        />
      </div>
      <div className="settings-row settings-row--switch">
        <div className="settings-row__label-group">
          <span className="settings-row__label">副露スマート入力</span>
        </div>
        <Switch
          label="副露スマート入力"
          selected={smartMeldInput}
          onSelectedChange={checked => {
            updateAppSettings({ smartMeldInput: checked });
          }}
        />
      </div>
    </section>
  );
}
