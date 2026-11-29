// @vitest-environment happy-dom
import { act, cleanup, render, waitFor } from '@testing-library/react';
import { type Dispatch, useEffect } from 'react';
import type React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppContent } from './App';
import { type AppAction, AppStateProvider, useAppDispatch } from './state';

// happy-dom 21.x は HTMLElement.prototype.attachInternals 未実装のため、
// Material Web (@material/web) の form-associated 要素がマウント時に呼ぶ最小シムを定義する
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

const { gate, release, log } = vi.hoisted(() => {
  let resolveGate: (() => void) | null = null;
  const gate = new Promise<void>(resolve => {
    resolveGate = resolve;
  });
  const release = () => {
    if (resolveGate) {
      const fn = resolveGate;
      resolveGate = null;
      fn();
    }
  };
  return { gate, release, log: [] as string[] };
});

vi.mock('./screen/HelpScreen', async importOriginal => {
  log.push('help-import-start');
  await gate;
  log.push('help-import-done');
  return importOriginal();
});

vi.mock('./engine/engine-run', async importOriginal => {
  const actual = await importOriginal<typeof import('./engine/engine-run')>();
  return {
    ...actual,
    createEngineRunner: (
      ...args: Parameters<typeof actual.createEngineRunner>
    ) => {
      const runner = actual.createEngineRunner(...args);
      const origDispose = runner.dispose;
      return {
        ...runner,
        dispose: () => {
          log.push('dispose');
          origDispose();
        }
      };
    }
  };
});

function DispatchProbe({
  onDispatch
}: {
  onDispatch: (d: Dispatch<AppAction>) => void;
}): React.JSX.Element | null {
  const dispatch = useAppDispatch();
  useEffect(() => {
    onDispatch(dispatch);
  }, [dispatch, onDispatch]);
  return null;
}

const WAIT_TIMEOUT_MS = 10_000;

describe('AppContent Suspense の key による画面破棄と読込中の表示', () => {
  const originalScrollIntoView = Element.prototype.scrollIntoView;

  afterEach(() => {
    release();
    cleanup();
    Element.prototype.scrollIntoView = originalScrollIntoView;
    vi.restoreAllMocks();
    log.length = 0;
  });

  it('I146-K1: 未読込の画面へ切り替えた時点で前の画面がアンマウントされて dispose が呼ばれ、読込中は空のまま、読込後に Help の scrollIntoView が呼ばれる', async () => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    Element.prototype.scrollIntoView = () => {
      log.push('scrollIntoView');
    };

    let dispatch: Dispatch<AppAction> | null = null;
    const view = render(
      <AppStateProvider>
        <AppContent />
        <DispatchProbe
          onDispatch={d => {
            dispatch = d;
          }}
        />
      </AppStateProvider>
    );

    const getDispatch = (): Dispatch<AppAction> => {
      if (!dispatch) throw new Error('dispatch 未初期化');
      return dispatch;
    };

    // 2. engine へ遷移して描画完了を待つ
    act(() => {
      getDispatch()({ type: 'navigate', screen: 'engine' });
    });
    await waitFor(
      () => {
        expect(view.container.querySelector('.engine-screen')).not.toBeNull();
      },
      { timeout: WAIT_TIMEOUT_MS }
    );

    // 3. 未読込の Help へ切り替えた時点で EngineScreen がアンマウントされ dispose が呼ばれる
    act(() => {
      getDispatch()({
        type: 'open-help',
        focus: 'engine',
        returnTo: 'engine'
      });
    });
    await waitFor(
      () => {
        expect(log.filter(x => x === 'dispose')).toEqual(['dispose']);
      },
      { timeout: WAIT_TIMEOUT_MS }
    );

    // 4. 読込中のためコンテナは空で、Help の読込完了はまだ記録されていない
    expect(view.container.innerHTML).toBe('');
    expect(log.includes('help-import-done')).toBe(false);

    // 5. 保留を解くと Help が描画され、scrollIntoView が 1 回呼ばれる
    release();
    await waitFor(
      () => {
        expect(view.container.querySelector('#help-engine')).not.toBeNull();
        expect(log.filter(x => x === 'scrollIntoView')).toEqual([
          'scrollIntoView'
        ]);
      },
      { timeout: WAIT_TIMEOUT_MS }
    );

    expect(log.filter(x => x === 'help-import-start')).toEqual([
      'help-import-start'
    ]);
    expect(log.filter(x => x === 'help-import-done')).toEqual([
      'help-import-done'
    ]);
  }, 30_000);
});
