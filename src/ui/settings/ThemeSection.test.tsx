// @vitest-environment happy-dom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const setAppThemeMock = vi.fn();
const setTileThemeMock = vi.fn();

vi.mock('../theme', () => ({
  useTheme: () => ({
    preference: 'auto',
    resolved: 'light',
    setPreference: setAppThemeMock
  }),
  useTileTheme: () => ({
    preference: 'light',
    resolved: 'light',
    setPreference: setTileThemeMock
  })
}));

import { ThemeSection } from './ThemeSection';

describe('Issue #112: ThemeSection', () => {
  beforeEach(() => {
    setAppThemeMock.mockClear();
    setTileThemeMock.mockClear();
  });

  afterEach(() => {
    cleanup();
  });

  it('I112: 「テーマ」の下に見出し「牌」と牌のテーマ選択肢(自動/明/暗)が表示され切替できる', () => {
    const { container, getByRole } = render(<ThemeSection />);

    const titles = Array.from(
      container.querySelectorAll('.settings-section__title')
    ).map(el => el.textContent);
    expect(titles).toEqual(['テーマ', '牌']);

    const rows = container.querySelectorAll('.settings-theme-row');
    expect(rows.length).toBe(2);

    const tileGroup = getByRole('radiogroup', { name: '牌のテーマ' });
    const radios = Array.from(tileGroup.querySelectorAll('[role="radio"]'));
    expect(radios.map(el => el.textContent)).toEqual(['自動', '明', '暗']);
    expect(radios.map(el => el.getAttribute('aria-checked'))).toEqual([
      'false',
      'true',
      'false'
    ]);

    const darkButton = radios[2] as HTMLElement;
    fireEvent.click(darkButton);
    expect(setTileThemeMock).toHaveBeenCalledTimes(1);
    expect(setTileThemeMock).toHaveBeenCalledWith('dark');
    expect(setAppThemeMock).toHaveBeenCalledTimes(0);
  });
});
