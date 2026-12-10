// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { StrictMode } from 'react';
import type React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDefaultRule } from '../../core/rule';
import type { PwaUpdateState } from '../../pwa/use-pwa-update';
import { PwaUpdatePrompt } from '../pwa/PwaUpdatePrompt';
import {
  type AppState,
  AppStateProvider,
  useAppDispatch,
  useAppState
} from '../state';
import {
  INVALID_NOTICE,
  RULE_MISMATCH_NOTICE,
  SHARED_HAND_NOTICE_DURATION_MS,
  SharedHandLoader
} from './SharedHandLoader';
import { SharedHandUiProvider } from './SharedHandUiContext';

const { mockUsePwaUpdate } = vi.hoisted(() => ({
  mockUsePwaUpdate: vi.fn<() => PwaUpdateState>()
}));
vi.mock('../../pwa/use-pwa-update', () => ({ usePwaUpdate: mockUsePwaUpdate }));

// md-dialog を持ち込まず、onConfirm / onCancel だけを持つ代役にする
vi.mock('./SharedHandConfirmDialog', () => ({
  default: (props: {
    onConfirm: () => void;
    onCancel: () => void;
  }): React.JSX.Element => (
    <div data-testid="confirm">
      <button
        type="button"
        data-testid="confirm-open"
        onClick={props.onConfirm}
      >
        開く
      </button>
      <button
        type="button"
        data-testid="confirm-cancel"
        onClick={props.onCancel}
      >
        キャンセル
      </button>
    </div>
  )
}));

let latest: AppState;
let dispatchRef: ReturnType<typeof useAppDispatch>;

function Probe(): null {
  latest = useAppState();
  dispatchRef = useAppDispatch();
  return null;
}

function setHash(hash: string): void {
  window.history.replaceState(null, '', `/${hash}`);
}

function mountApp(strict = true) {
  const tree = (
    <AppStateProvider>
      <SharedHandUiProvider>
        <Probe />
        <PwaUpdatePrompt />
        <SharedHandLoader />
      </SharedHandUiProvider>
    </AppStateProvider>
  );
  return render(strict ? <StrictMode>{tree}</StrictMode> : tree);
}

const fireHashChange = (hash: string): void => {
  act(() => {
    setHash(hash);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  });
};

const notices = (c: HTMLElement): string[] =>
  [...c.querySelectorAll('.snackbar__message')].map(e => e.textContent ?? '');

describe('Issue #215: SharedHandLoader', () => {
  beforeEach(() => {
    mockUsePwaUpdate.mockReturnValue({
      needRefresh: false,
      updating: false,
      applyUpdate: () => Promise.resolve()
    });
  });
  afterEach(() => {
    cleanup();
    setHash('');
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('AC-9: 不正なハッシュ(StrictMode)で通知が 1 回出て残り、ハッシュが消える', () => {
    setHash('#v=1&h=2m');
    window.history.replaceState(null, '', '/?theme=dark#v=1&h=2m');
    const { container } = mountApp();
    expect(notices(container)).toEqual([INVALID_NOTICE]);
    expect(window.location.hash).toBe('');
    expect(window.location.search).toBe('?theme=dark');
    expect(latest.input.hand).toEqual([]);
  });

  it('AC-9: ok のハッシュ(StrictMode)で 1 回だけ読み込まれ、ハッシュが消える', () => {
    setHash('#v=1&h=123p456p789s555z11p&d=9p&w=ws');
    const { container } = mountApp();
    expect(latest.input.hand).toHaveLength(14);
    expect(latest.input.dora).toEqual([{ type: 'p', n: 9 }]);
    expect(latest.table.round).toBe('west');
    expect(latest.table.seat).toBe('south');
    expect(window.location.hash).toBe('');
    expect(notices(container)).toEqual([]);
    expect(container.querySelector('[data-testid="confirm"]')).toBeNull();
  });

  it('AC-9: 描画後に rule を変えてから hashchange を発火すると、新しい rule で判定される', () => {
    const { container } = mountApp();
    fireHashChange('#v=1&h=0p');
    expect(latest.input.hand).toEqual([{ type: 'p', n: 5, red: true }]);

    act(() => {
      dispatchRef({ type: 'clear-all' });
      dispatchRef({
        type: 'set-rule',
        rule: { ...createDefaultRule(), red: 0 }
      });
    });
    fireHashChange('#v=1&h=0p');
    expect(notices(container)).toEqual([RULE_MISMATCH_NOTICE]);
    expect(latest.input.hand).toEqual([]);
  });

  it('none のハッシュは何もせず、ハッシュも消さない', () => {
    setHash('#foo');
    const { container } = mountApp();
    expect(window.location.hash).toBe('#foo');
    expect(notices(container)).toEqual([]);
  });

  it('AC-14: 通知は「閉じる」で消え、6 秒で自動的に消える', () => {
    vi.useFakeTimers();
    setHash('#v=1&h=2m');
    const { container } = mountApp();
    expect(notices(container)).toEqual([INVALID_NOTICE]);
    fireEvent.click(container.querySelector('.snackbar__action') as Element);
    expect(notices(container)).toEqual([]);

    fireHashChange('#v=1&h=2m');
    expect(notices(container)).toEqual([INVALID_NOTICE]);
    act(() => {
      vi.advanceTimersByTime(SHARED_HAND_NOTICE_DURATION_MS - 1);
    });
    expect(notices(container)).toEqual([INVALID_NOTICE]);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(notices(container)).toEqual([]);
  });

  it('AC-10: 入力がある状態の ok は pending になり、別の ok で置き換わり、invalid では変わらず、キャンセルで入力は変わらない', async () => {
    const { container, getByTestId, findByTestId } = mountApp();
    act(() => {
      dispatchRef({ type: 'add-hand-tile', tile: { type: 'm', n: 1 } });
    });
    const before = latest.input;

    fireHashChange('#v=1&h=123p');
    expect(await findByTestId('confirm')).toBeTruthy();
    expect(latest.input).toBe(before);

    fireHashChange('#v=1&h=456s');
    fireHashChange('#v=1&h=2m');
    expect(notices(container)).toEqual([]);
    expect(latest.input).toBe(before);

    fireEvent.click(getByTestId('confirm-cancel'));
    expect(notices(container)).toEqual([INVALID_NOTICE]);
    expect(container.querySelector('[data-testid="confirm"]')).toBeNull();
    expect(latest.input).toBe(before);
    expect(window.location.hash).toBe('');

    // pending が 2 回目の ok(456s)に置き換わっていたことを「開く」で確かめる
    fireHashChange('#v=1&h=123p');
    fireHashChange('#v=1&h=456s');
    fireEvent.click(getByTestId('confirm-open'));
    expect(latest.input.hand).toEqual([
      { type: 's', n: 4 },
      { type: 's', n: 5, red: false },
      { type: 's', n: 6 }
    ]);
  });

  it('AC-10: 確認待ちの間は、入力が空になっても次の ok を直接読み込まず pending に置き換える', async () => {
    const { findByTestId } = mountApp();
    act(() => {
      dispatchRef({ type: 'add-hand-tile', tile: { type: 'm', n: 1 } });
    });
    fireHashChange('#v=1&h=123p');
    await findByTestId('confirm');
    act(() => {
      dispatchRef({ type: 'clear-all' });
    });
    fireHashChange('#v=1&h=456s');
    expect(latest.input.hand).toEqual([]);
  });

  it('確認待ちの間に北が役牌に変わると、「開く」で適用されず通知が出て入力が残る', async () => {
    const { container, getByTestId, findByTestId } = mountApp();
    act(() => {
      dispatchRef({ type: 'add-hand-tile', tile: { type: 'm', n: 1 } });
    });
    const before = latest.input;
    fireHashChange('#v=1&h=123p&n=1');
    await findByTestId('confirm');
    act(() => {
      dispatchRef({
        type: 'set-rule',
        rule: { ...createDefaultRule(), north: 'yakuhai' }
      });
    });
    fireEvent.click(getByTestId('confirm-open'));
    expect(latest.input).toEqual(before);
    expect(container.querySelector('[data-testid="confirm"]')).toBeNull();
    expect(notices(container)).toEqual([RULE_MISMATCH_NOTICE]);
  });

  it('確認待ちの間に赤の枚数が変わっても、合っていれば従来どおり適用される', async () => {
    const { getByTestId, findByTestId } = mountApp();
    act(() => {
      dispatchRef({ type: 'add-hand-tile', tile: { type: 'm', n: 1 } });
    });
    fireHashChange('#v=1&h=123p');
    await findByTestId('confirm');
    act(() => {
      dispatchRef({
        type: 'set-rule',
        rule: { ...createDefaultRule(), red: 2 }
      });
    });
    // red 変更で入力は全消去されるが、確認待ちの牌姿は現在のルールで有効
    fireEvent.click(getByTestId('confirm-open'));
    expect(latest.input.hand).toHaveLength(3);
  });

  it('確認待ち中の通知は保留し、キャンセル後に表示してそこから 6 秒で消す', async () => {
    const { container, getByTestId, findByTestId } = mountApp();
    act(() => {
      dispatchRef({ type: 'add-hand-tile', tile: { type: 'm', n: 1 } });
    });
    fireHashChange('#v=1&h=123p');
    await findByTestId('confirm');
    vi.useFakeTimers();
    fireHashChange('#v=1&h=2m');
    act(() => {
      vi.advanceTimersByTime(SHARED_HAND_NOTICE_DURATION_MS * 2);
    });
    expect(notices(container)).toEqual([]);

    fireEvent.click(getByTestId('confirm-cancel'));
    expect(notices(container)).toEqual([INVALID_NOTICE]);
    act(() => {
      vi.advanceTimersByTime(SHARED_HAND_NOTICE_DURATION_MS - 1);
    });
    expect(notices(container)).toEqual([INVALID_NOTICE]);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(notices(container)).toEqual([]);
  });

  it('保留中の通知がある間も更新通知は割り込まない', async () => {
    mockUsePwaUpdate.mockReturnValue({
      needRefresh: true,
      updating: false,
      applyUpdate: () => Promise.resolve()
    });
    const { container, getByTestId, findByTestId } = mountApp();
    act(() => {
      dispatchRef({ type: 'add-hand-tile', tile: { type: 'm', n: 1 } });
    });
    fireHashChange('#v=1&h=123p');
    await findByTestId('confirm');
    fireHashChange('#v=1&h=2m');
    expect(notices(container)).toEqual([]);
    fireEvent.click(getByTestId('confirm-cancel'));
    expect(notices(container)).toEqual([INVALID_NOTICE]);
  });

  it('AC-15: 全消去の後は確認なしで置き換わる', () => {
    const { container } = mountApp();
    act(() => {
      dispatchRef({ type: 'add-hand-tile', tile: { type: 'm', n: 1 } });
      dispatchRef({ type: 'clear-all' });
    });
    fireHashChange('#v=1&h=123p');
    expect(container.querySelector('[data-testid="confirm"]')).toBeNull();
    expect(latest.input.hand).toHaveLength(3);
  });

  it('AC-18: 牌姿の通知が出ている間は更新通知を出さず、消えてから出す', () => {
    vi.useFakeTimers();
    mockUsePwaUpdate.mockReturnValue({
      needRefresh: true,
      updating: false,
      applyUpdate: () => Promise.resolve()
    });
    setHash('#v=1&h=2m');
    const { container } = mountApp();
    expect(notices(container)).toEqual([INVALID_NOTICE]);

    act(() => {
      vi.advanceTimersByTime(SHARED_HAND_NOTICE_DURATION_MS);
    });
    expect(notices(container)).toEqual(['新しいバージョンがあります']);
  });
});
