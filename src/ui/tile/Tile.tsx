import { type JSX, useContext, useState } from 'react';
import type { TileOrBack } from '../../core/tile';
import { tileImageOf, tileLabelOf } from './tile-image';
import { TileThemeContext } from './tile-theme-context';
import './tile.css';

export interface TileProps {
  tile: TileOrBack;
  selected?: boolean; // 指定時のみ aria-pressed を出す(トグル状態を持つ牌用)。未指定は選択なし
  onClick?: () => void; // 指定時のみ button として振る舞う
  'aria-label'?: string; // 既定は牌名
}

export function Tile(props: TileProps): JSX.Element {
  const { tile, selected, onClick, 'aria-label': customLabel } = props;
  const label = customLabel ?? tileLabelOf(tile);
  const theme = useContext(TileThemeContext);
  const [failedDarkUrl, setFailedDarkUrl] = useState<string | null>(null);

  const primaryImage = tileImageOf(tile, theme);
  const isFallback =
    theme === 'dark' &&
    failedDarkUrl !== null &&
    (failedDarkUrl === primaryImage.base ||
      (primaryImage.face !== null && failedDarkUrl === primaryImage.face));
  const { base, face } = isFallback ? tileImageOf(tile, 'light') : primaryImage;
  const activeTheme = theme === 'dark' && !isFallback ? 'dark' : 'light';
  const watchDarkError = activeTheme === 'dark';

  const className = selected === true ? 'tile tile--selected' : 'tile';
  const images = (
    <>
      <img
        src={base}
        alt=""
        className="tile__base"
        onError={watchDarkError ? () => setFailedDarkUrl(base) : undefined}
      />
      {face && (
        <img
          src={face}
          alt=""
          className="tile__face"
          onError={watchDarkError ? () => setFailedDarkUrl(face) : undefined}
        />
      )}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        className={className}
        data-tile-theme={activeTheme === 'dark' ? 'dark' : undefined}
        onClick={onClick}
        aria-label={label}
        aria-pressed={selected}
      >
        {images}
      </button>
    );
  }

  return (
    <span
      role="img"
      className={className}
      data-tile-theme={activeTheme === 'dark' ? 'dark' : undefined}
      aria-label={label}
    >
      {images}
    </span>
  );
}
