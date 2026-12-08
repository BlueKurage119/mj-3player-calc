// @vitest-environment happy-dom
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { act, cleanup, fireEvent, render } from '@testing-library/react';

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
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDefaultRule } from '../../core/rule';
import type { Tile } from '../../core/tile';
import type { ResultState } from '../calc/result-state';
import {
  type AppAction,
  type AppState,
  appReducer,
  createInitialState
} from '../state';
import { updateAppSettings } from '../theme/theme-config';

const holder = vi.hoisted(() => ({
  state: undefined as unknown as AppState,
  dispatch: vi.fn<(action: AppAction) => void>(),
  dispatchedActions: [] as AppAction[],
  resultState: { status: 'ok', result: null } as ResultState
}));

vi.mock('../state', async importOriginal => {
  const actual = await importOriginal<typeof import('../state')>();
  return {
    ...actual,
    useAppState: () => holder.state,
    useAppDispatch: () => holder.dispatch
  };
});

vi.mock('../calc/use-result', () => ({
  useResult: () => holder.resultState
}));

const { CallChips } = await import('./CallChips');
const { TilePalette } = await import('./TilePalette');
const { Tenkey } = await import('./Tenkey');
const { useTenkeyKeyboard } = await import('./use-tenkey-keyboard');
const { MainScreen } = await import('../screen/MainScreen');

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

const t = (code: string): Tile => {
  const head = code[0];
  const suit = code[1];
  if (head === '0' && (suit === 'p' || suit === 's')) {
    return { type: suit, n: 5, red: true };
  }
  const n = Number(head);
  if (suit === 'z') {
    return { type: 'z', n: n as 1 | 2 | 3 | 4 | 5 | 6 | 7 };
  }
  if ((suit === 'm' || suit === 'p' || suit === 's') && n === 5) {
    return { type: suit, n: 5, red: false };
  }
  return {
    type: suit as 'm' | 'p' | 's',
    n: n as 1 | 2 | 3 | 4 | 6 | 7 | 8 | 9
  };
};

const makeState = (
  handCodes: string[],
  overrides: Partial<AppState> & {
    melds?: AppState['input']['melds'];
  } = {}
): AppState => {
  const base = createInitialState({ ...createDefaultRule(), red: 1 });
  const { melds, ...rest } = overrides;
  return {
    ...base,
    input: {
      ...base.input,
      hand: handCodes.map(t),
      melds: melds ?? []
    },
    inputFocus: { type: 'hand' },
    ...rest
  };
};

describe('D4-1: CallChips (C17, C18, C19, C29)', () => {
  beforeEach(() => {
    ensureLocalStorage();
    window.localStorage.clear();
    holder.dispatchedActions = [];
    holder.dispatch = vi.fn((action: AppAction) => {
      holder.dispatchedActions.push(action);
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('D4-1-C18: 1段目のチップ表示と押下時の dispatch・非手牌時は0個', () => {
    // C3 相当: 1s が 4 枚で pon(1件) と kan(minkan/ankan 2件)
    holder.state = makeState(
      [
        '1s',
        '1s',
        '1s',
        '2p',
        '3p',
        '4p',
        '6p',
        '7p',
        '8p',
        '2s',
        '3s',
        '5z',
        '5z',
        '1s'
      ],
      { callPrompt: { stage: null } }
    );
    const { container, rerender } = render(<CallChips />);
    const chips = Array.from(container.querySelectorAll('md-assist-chip'));
    expect(chips.map(c => c.textContent)).toEqual(['ポン', 'カン']);

    fireEvent.click(chips[0] as HTMLElement);
    expect(holder.dispatchedActions[0]).toEqual({
      type: 'apply-call',
      candidate: { kind: 'pon', tile: t('1s') }
    });

    fireEvent.click(chips[1] as HTMLElement);
    expect(holder.dispatchedActions[1]).toEqual({
      type: 'open-call-stage',
      group: 'kan'
    });

    // 北抜きのみ成立
    holder.dispatchedActions = [];
    holder.state = makeState(
      [
        '4z',
        '1p',
        '2p',
        '3p',
        '4p',
        '6p',
        '7p',
        '8p',
        '1s',
        '2s',
        '3s',
        '5z',
        '5z',
        '9s'
      ],
      { callPrompt: { stage: null } }
    );
    rerender(<CallChips />);
    const nukiChips = Array.from(container.querySelectorAll('md-assist-chip'));
    expect(nukiChips.map(c => c.textContent)).toEqual(['北抜き']);
    fireEvent.click(nukiChips[0] as HTMLElement);
    expect(holder.dispatchedActions).toEqual([
      { type: 'apply-call', candidate: { kind: 'nuki' } }
    ]);

    // callPrompt === null のとき 0 個
    holder.state = { ...holder.state, callPrompt: null };
    rerender(<CallChips />);
    expect(container.querySelectorAll('md-assist-chip')).toHaveLength(0);

    // 対象がドラのとき 0 個
    holder.state = {
      ...holder.state,
      callPrompt: { stage: null },
      inputFocus: { type: 'dora' }
    };
    rerender(<CallChips />);
    expect(container.querySelectorAll('md-assist-chip')).toHaveLength(0);
  });

  it('D4-1-C19: 2段目のチップ表示(戻る・明槓/暗槓の牌並びと aria-label・赤の選択)', () => {
    holder.state = makeState(
      [
        '1s',
        '1s',
        '1s',
        '2p',
        '3p',
        '4p',
        '6p',
        '7p',
        '8p',
        '2s',
        '3s',
        '5z',
        '5z',
        '1s'
      ],
      { callPrompt: { stage: 'kan' } }
    );
    const { container, rerender } = render(<CallChips />);
    const kanChips = Array.from(container.querySelectorAll('md-assist-chip'));
    expect(kanChips).toHaveLength(3);
    expect(kanChips[0]?.textContent).toBe('戻る');
    expect(kanChips[1]?.getAttribute('aria-label')).toBe('明槓 一索');
    expect(kanChips[2]?.getAttribute('aria-label')).toBe('暗槓 一索');

    const minkanTiles = Array.from(
      kanChips[1]?.querySelectorAll('.tile') ?? []
    ).map(el => el.getAttribute('aria-label'));
    expect(minkanTiles).toEqual(['1索', '1索', '1索', '1索']);
    expect(minkanTiles.filter(label => label === '裏')).toHaveLength(0);

    const ankanTiles = Array.from(
      kanChips[2]?.querySelectorAll('.tile') ?? []
    ).map(el => el.getAttribute('aria-label'));
    expect(ankanTiles).toEqual(['裏', '1索', '1索', '裏']);

    fireEvent.click(kanChips[0] as HTMLElement);
    expect(holder.dispatchedActions).toEqual([{ type: 'close-call-stage' }]);

    // C6a: 赤の選択 (0p5p5p + 5p)
    holder.state = makeState(
      [
        '0p',
        '5p',
        '5p',
        '1p',
        '2p',
        '3p',
        '7p',
        '8p',
        '1s',
        '2s',
        '3s',
        '5z',
        '5z',
        '5p'
      ],
      { callPrompt: { stage: 'pon' } }
    );
    rerender(<CallChips />);
    const ponChips = Array.from(container.querySelectorAll('md-assist-chip'));
    expect(ponChips).toHaveLength(3);
    expect(ponChips[0]?.textContent).toBe('戻る');
    expect(ponChips[1]?.getAttribute('aria-label')).toBe('ポン 五筒 赤なし');
    expect(ponChips[2]?.getAttribute('aria-label')).toBe('ポン 五筒 赤あり');
  });

  it('D4-1-C29: 加槓の2段目チップは4枚表向き(裏牌0・回転指定無し)', () => {
    holder.state = makeState(
      ['2p', '3p', '4p', '6p', '7p', '8p', '1s', '2s', '3s', '5z', '1p'],
      {
        melds: [{ type: 'pon', tile: t('1p') }],
        callPrompt: { stage: 'kan' }
      }
    );
    const { container } = render(<CallChips />);
    const chips = Array.from(container.querySelectorAll('md-assist-chip'));
    expect(chips).toHaveLength(2);
    expect(chips[1]?.getAttribute('aria-label')).toBe('加槓 一筒');
    const kakanTiles = Array.from(
      chips[1]?.querySelectorAll('.tile') ?? []
    ).map(el => el.getAttribute('aria-label'));
    expect(kakanTiles).toEqual(['1筒', '1筒', '1筒', '1筒']);
    expect(kakanTiles.filter(label => label === '裏')).toHaveLength(0);
    // 理由: 横向き回転用のスタイル・クラスが付与されていないことを確認するため
    expect(chips[1]?.innerHTML.includes('rotate')).toBe(false);
  });

  it('D4-1-C17: src/ui 配下のテスト以外の tsx に「チー」が含まれない', () => {
    const uiDir = path.resolve(process.cwd(), 'src/ui');
    const collectTsx = (dir: string): string[] => {
      const entries = readdirSync(dir, { withFileTypes: true });
      const results: string[] = [];
      for (const entry of entries) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          results.push(...collectTsx(full));
        } else if (
          entry.name.endsWith('.tsx') &&
          !entry.name.endsWith('.test.tsx')
        ) {
          results.push(full);
        }
      }
      return results;
    };

    const hits = collectTsx(uiDir).filter(filePath =>
      readFileSync(filePath, 'utf8').includes('チー')
    );
    expect(hits).toEqual([]);
  });
});

describe('D4-1: 全経路 P1〜P4 で smartCall が渡りチップ表示が連動する (C26)', () => {
  const hand13Codes = [
    '1p',
    '1p',
    '2p',
    '3p',
    '4p',
    '6p',
    '7p',
    '8p',
    '1s',
    '2s',
    '3s',
    '5z',
    '5z'
  ];

  const setupLiveDispatch = (initial: AppState) => {
    holder.state = initial;
    holder.dispatchedActions = [];
    let forceRender: (() => void) | null = null;
    holder.dispatch = vi.fn((action: AppAction) => {
      holder.dispatchedActions.push(action);
      holder.state = appReducer(holder.state, action);
      forceRender?.();
    });
    return (setter: () => void) => {
      forceRender = setter;
    };
  };

  function KeyboardProbe({
    bindRerender
  }: {
    bindRerender: (fn: () => void) => void;
  }) {
    const [, setTick] = useState(0);
    bindRerender(() => setTick(n => n + 1));
    useTenkeyKeyboard();
    return <CallChips />;
  }

  beforeEach(() => {
    ensureLocalStorage();
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it('D4-1-C26-P1: パレット入力で smartCall:true/false が渡りチップが出現/非出現', () => {
    for (const enabled of [true, false]) {
      updateAppSettings({ smartMeldInput: enabled });
      const bindRerender = setupLiveDispatch(makeState(hand13Codes));

      function Harness() {
        const [, setTick] = useState(0);
        bindRerender(() => setTick(n => n + 1));
        return (
          <>
            <TilePalette />
            <CallChips />
          </>
        );
      }

      const { container, unmount } = render(<Harness />);
      const key1p = container.querySelector(
        'button.tile-palette__key[aria-label="1筒"]'
      ) as HTMLButtonElement;
      fireEvent.click(key1p);

      expect(holder.dispatchedActions).toEqual([
        { type: 'add-hand-tile', tile: t('1p'), smartCall: enabled }
      ]);
      const chips = Array.from(container.querySelectorAll('md-assist-chip'));
      if (enabled) {
        expect(chips.map(c => c.textContent)).toEqual(['ポン']);
      } else {
        expect(chips).toHaveLength(0);
      }
      unmount();
    }
  });

  it('D4-1-C26-P2: 画面テンキー確定キーで smartCall:true/false が渡りチップが出現/非出現', () => {
    for (const enabled of [true, false]) {
      updateAppSettings({ smartMeldInput: enabled });
      const bindRerender = setupLiveDispatch(
        makeState(hand13Codes, { sheetMode: 'tenkey', tenkeyBuffer: '1' })
      );

      function Harness() {
        const [, setTick] = useState(0);
        bindRerender(() => setTick(n => n + 1));
        return (
          <>
            <Tenkey />
            <CallChips />
          </>
        );
      }

      const { container, unmount } = render(<Harness />);
      const commitP = container.querySelector(
        'button.tenkey__key--suit[aria-label="筒子"]'
      ) as HTMLButtonElement;
      fireEvent.click(commitP);

      expect(holder.dispatchedActions).toEqual([
        { type: 'tenkey-commit', suit: 'p', smartCall: enabled }
      ]);
      const chips = Array.from(container.querySelectorAll('md-assist-chip'));
      if (enabled) {
        expect(chips.map(c => c.textContent)).toEqual(['ポン']);
      } else {
        expect(chips).toHaveLength(0);
      }
      unmount();
    }
  });

  it('D4-1-C26-P3: 物理キーボードの数字→確定キーで smartCall:true/false が渡りチップが出現/非出現', () => {
    for (const enabled of [true, false]) {
      updateAppSettings({ smartMeldInput: enabled });
      const bindRerender = setupLiveDispatch(
        makeState(hand13Codes, { sheetMode: 'tenkey' })
      );

      const { container, unmount } = render(
        <KeyboardProbe bindRerender={bindRerender} />
      );

      act(() => {
        document.body.dispatchEvent(
          new KeyboardEvent('keydown', { key: '1', bubbles: true })
        );
      });
      act(() => {
        document.body.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'p', bubbles: true })
        );
      });

      expect(holder.dispatchedActions).toEqual([
        { type: 'tenkey-digit', digit: '1' },
        { type: 'tenkey-commit', suit: 'p', smartCall: enabled }
      ]);
      const chips = Array.from(container.querySelectorAll('md-assist-chip'));
      if (enabled) {
        expect(chips.map(c => c.textContent)).toEqual(['ポン']);
      } else {
        expect(chips).toHaveLength(0);
      }
      unmount();
    }
  });

  it('D4-1-C26-P4: 結果欄の牌タップ(tileActions.tsumo)で smartCall:true/false が渡りチップが出現/非出現', () => {
    holder.resultState = {
      status: 'ok',
      result: {
        type: 'tempai',
        tileAvailabilities: [{ tile: t('1p'), count: 2 }]
      }
    };

    for (const enabled of [true, false]) {
      updateAppSettings({ smartMeldInput: enabled });
      const bindRerender = setupLiveDispatch(
        makeState(hand13Codes, { inputFocus: null })
      );

      function Harness() {
        const [, setTick] = useState(0);
        bindRerender(() => setTick(n => n + 1));
        return <MainScreen />;
      }

      const { container, unmount } = render(<Harness />);
      const tsumoButton = container.querySelector(
        'button.tile[aria-label="1筒をツモ"]'
      ) as HTMLButtonElement;
      expect(tsumoButton).not.toBeNull();
      fireEvent.click(tsumoButton);

      expect(holder.dispatchedActions).toEqual([
        { type: 'add-hand-tile', tile: t('1p'), smartCall: enabled }
      ]);
      const chips = Array.from(container.querySelectorAll('md-assist-chip'));
      expect(holder.state.inputFocus).toBeNull();
      if (enabled) {
        expect(chips.map(c => c.textContent)).toEqual(['ポン']);
        // シート閉時のチップはドック内に描画される
        expect(chips.every(c => c.closest('.bottom-dock') !== null)).toBe(true);
      } else {
        expect(chips).toHaveLength(0);
      }
      unmount();
    }
  });
});

describe('D4-1: シート閉時の挙動 (C21d)', () => {
  const c3Codes = [
    '1s',
    '1s',
    '1s',
    '2p',
    '3p',
    '4p',
    '6p',
    '7p',
    '8p',
    '2s',
    '3s',
    '5z',
    '5z',
    '1s'
  ];

  beforeEach(() => {
    ensureLocalStorage();
    window.localStorage.clear();
    holder.dispatchedActions = [];
    holder.dispatch = vi.fn((action: AppAction) => {
      holder.dispatchedActions.push(action);
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('D4-1-C21d: inputFocus===null でもチップが出て、押下で同じ dispatch・ドラでは0個', () => {
    holder.state = makeState(c3Codes, {
      inputFocus: null,
      callPrompt: { stage: null }
    });
    const { container, rerender } = render(<CallChips />);
    let chips = Array.from(container.querySelectorAll('md-assist-chip'));
    expect(chips.map(c => c.textContent)).toEqual(['ポン', 'カン']);

    fireEvent.click(chips[1] as HTMLElement);
    expect(holder.dispatchedActions).toEqual([
      { type: 'open-call-stage', group: 'kan' }
    ]);

    holder.state = {
      ...holder.state,
      callPrompt: { stage: 'kan' }
    };
    rerender(<CallChips />);
    chips = Array.from(container.querySelectorAll('md-assist-chip'));
    fireEvent.click(chips[0] as HTMLElement);
    expect(holder.dispatchedActions[1]).toEqual({ type: 'close-call-stage' });
    fireEvent.click(chips[1] as HTMLElement);
    expect(holder.dispatchedActions[2]?.type).toBe('apply-call');

    holder.state = {
      ...holder.state,
      callPrompt: { stage: null },
      inputFocus: { type: 'dora' }
    };
    rerender(<CallChips />);
    expect(container.querySelectorAll('md-assist-chip')).toHaveLength(0);
  });

  it('D4-1-C21d: シート閉で満杯 → callPrompt が立ち inputFocus は null のまま。open-sheet で消える。ドック中は立たない', () => {
    const hand13 = c3Codes.slice(0, 13);
    const closed = makeState(hand13, { inputFocus: null });
    const next = appReducer(closed, {
      type: 'add-hand-tile',
      tile: t('1s'),
      smartCall: true
    });
    expect(next.callPrompt).not.toBeNull();
    expect(next.inputFocus).toBeNull();
    expect(
      appReducer(next, { type: 'open-sheet', target: { type: 'hand' } })
        .callPrompt
    ).toBeNull();

    const dora = makeState(hand13, { inputFocus: { type: 'dora' } });
    expect(
      appReducer(dora, {
        type: 'add-hand-tile',
        tile: t('1s'),
        smartCall: true
      }).callPrompt
    ).toBeNull();
  });
});
