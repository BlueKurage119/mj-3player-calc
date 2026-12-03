import type React from 'react';
import { ConnectedButtonGroup } from '../expressive/ConnectedButtonGroup';
import {
  type ThemePreference,
  type TileThemePreference,
  useTheme,
  useTileTheme
} from '../theme';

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
    </section>
  );
}
