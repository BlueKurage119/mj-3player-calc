// @vitest-environment happy-dom
import { act, cleanup, render } from '@testing-library/react';
import { type ReactNode, useEffect } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { SharedHandUiProvider } from '../share-link/SharedHandUiContext';
import { useSetSharedHandUiFlags } from '../share-link/SharedHandUiContext';
import {
  type AppState,
  AppStateProvider,
  useAppDispatch,
  useAppState
} from '../state';
import { useTenkeyKeyboard } from './use-tenkey-keyboard';

let latest: AppState;
let setPending: (pending: boolean) => void;

function Harness(): null {
  latest = useAppState();
  const dispatch = useAppDispatch();
  const setFlags = useSetSharedHandUiFlags();
  setPending = pending => {
    setFlags({ noticeActive: false, confirmPending: pending });
  };
  useTenkeyKeyboard();
  useEffect(() => {
    dispatch({ type: 'open-sheet', target: { type: 'hand' } });
  }, [dispatch]);
  return null;
}

const wrap = (children: ReactNode) => (
  <AppStateProvider>
    <SharedHandUiProvider>{children}</SharedHandUiProvider>
  </AppStateProvider>
);

const press = (key: string): void => {
  act(() => {
    document.body.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
    );
  });
};

describe('Issue #215: 確認待ちの間は物理キーを入力に反映しない', () => {
  afterEach(() => {
    cleanup();
  });

  it('確認待ちでなければ反映され、確認待ちの間は手牌も tenkeyBuffer も変わらない', () => {
    render(wrap(<Harness />));
    expect(latest.inputFocus).toEqual({ type: 'hand' });

    press('1');
    expect(latest.tenkeyBuffer).toBe('1');

    act(() => {
      setPending(true);
    });
    press('2');
    press('p');
    expect(latest.tenkeyBuffer).toBe('1');
    expect(latest.input.hand).toEqual([]);

    act(() => {
      setPending(false);
    });
    press('p');
    expect(latest.tenkeyBuffer).toBe('');
    expect(latest.input.hand).toEqual([{ type: 'p', n: 1 }]);
  });
});
