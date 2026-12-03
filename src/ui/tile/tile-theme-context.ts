import { createContext } from 'react';
import type { TileTheme } from '../theme/theme-config';

export const TileThemeContext = createContext<TileTheme>('light');
