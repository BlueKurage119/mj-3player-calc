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
import { loadAppSettings } from '../theme/theme-config';

if (
  typeof HTMLElement !== 'undefined' &&
  typeof HTMLElement.prototype.attachInternals !== 'function'
) {
  HTMLElement.prototype.attachInternals = function (): ElementInternals {
    return {
      form: null,
      labels: [] as unknown as NodeList,
      shadowRoot: this.shadowRoot,
      states: new Set() as unknown as CustomStateSet,
      validationMessage: '',
      validity: {} as ValidityState,
      willValidate: true,
      checkValidity: () => true,
      reportValidity: () => true,
      setFormValue: () => {},
      setValidity: () => {}
    } as unknown as ElementInternals;
  };
}

const ensureLocalStorage = () => {
  if (typeof window.localStorage !== 'undefined') return;
  const store = new Map<string, string>();
  const mockStorage: Storage = {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: key => store.get(key) ?? null,
    key: idx => Array.from(store.keys())[idx] ?? null,
    removeItem: key => {
      store.delete(key);
    },
    setItem: (key, val) => {
      store.set(key, val);
    }
  };
  Object.defineProperty(window, 'localStorage', {
    value: mockStorage,
    configurable: true
  });
  Object.defineProperty(globalThis, 'localStorage', {
    value: mockStorage,
    configurable: true
  });
};

describe('Issue #112: ThemeSection', () => {
  beforeEach(() => {
    ensureLocalStorage();
    window.localStorage.clear();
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

  it('D4-1-C23-C27: 「牌」のテーマ選択肢より後に「副露スマート入力」スイッチがあり切り替えで保存される', () => {
    const { container, getByRole } = render(<ThemeSection />);

    const titles = Array.from(
      container.querySelectorAll('.settings-section__title')
    );
    expect(titles.map(el => el.textContent)).toEqual(['テーマ', '牌']);

    const tileGroup = getByRole('radiogroup', { name: '牌のテーマ' });
    const switchEl = container.querySelector(
      'md-switch[aria-label="副露スマート入力"]'
    ) as (HTMLElement & { selected: boolean }) | null;
    expect(switchEl).not.toBeNull();
    expect(switchEl?.selected).toBe(true);

    // 「牌」見出しおよび「牌のテーマ」より後の DOM 順にあること
    const tileHeading = titles[1] as HTMLElement;
    expect(
      Boolean(
        tileHeading.compareDocumentPosition(switchEl as HTMLElement) &
          Node.DOCUMENT_POSITION_FOLLOWING
      )
    ).toBe(true);
    expect(
      Boolean(
        tileGroup.compareDocumentPosition(switchEl as HTMLElement) &
          Node.DOCUMENT_POSITION_FOLLOWING
      )
    ).toBe(true);

    // スイッチの切り替えで保存されること
    if (switchEl) {
      switchEl.selected = false;
      fireEvent(switchEl, new Event('change'));
    }
    expect(loadAppSettings().smartMeldInput).toBe(false);
    expect(switchEl?.selected).toBe(false);
  });
});
