// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HelpView } from './HelpScreen';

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

interface ScrollCall {
  id: string;
  arg: boolean | ScrollIntoViewOptions | undefined;
  headerHeightVar: string;
}

describe('I183: ヘルプ画面アンカースクロール (I183-T1〜T6)', () => {
  let headerHeight = 64;
  let resizeCallback: ResizeObserverCallback | null = null;
  let observeMock = vi.fn();
  let disconnectMock = vi.fn();
  let scrollCalls: ScrollCall[] = [];
  let originalScrollIntoView:
    | typeof Element.prototype.scrollIntoView
    | undefined;
  let hasOwnScrollIntoView = false;

  beforeEach(() => {
    headerHeight = 64;
    resizeCallback = null;
    observeMock = vi.fn();
    disconnectMock = vi.fn();
    scrollCalls = [];

    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(
      function (this: HTMLElement) {
        return this.classList.contains('app-header') ? headerHeight : 0;
      }
    );

    class MockResizeObserver {
      constructor(callback: ResizeObserverCallback) {
        resizeCallback = callback;
      }
      observe = observeMock;
      unobserve = vi.fn();
      disconnect = disconnectMock;
    }
    vi.stubGlobal('ResizeObserver', MockResizeObserver);

    hasOwnScrollIntoView = Object.prototype.hasOwnProperty.call(
      Element.prototype,
      'scrollIntoView'
    );
    originalScrollIntoView = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function (
      this: Element,
      arg?: boolean | ScrollIntoViewOptions
    ) {
      const helpScreen = document.querySelector<HTMLElement>('.help-screen');
      scrollCalls.push({
        id: this.id,
        arg,
        headerHeightVar:
          helpScreen?.style.getPropertyValue('--app-header-height') ?? ''
      });
    };
  });

  afterEach(() => {
    cleanup();
    if (hasOwnScrollIntoView) {
      Element.prototype.scrollIntoView =
        originalScrollIntoView as typeof Element.prototype.scrollIntoView;
    } else {
      Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
    }
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('I183-T1: help.css の .help-screen__anchor に scroll-margin-top の宣言がある', () => {
    const css = readFileSync(join(__dirname, '../help/help.css'), 'utf8');
    // コメントは検査対象から除く(コメント中の説明語で誤検知しないため)
    const body = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const anchorRule =
      /\.help-screen__anchor\s*\{([^}]*)\}/.exec(body)?.[1] ?? '';

    expect(anchorRule).not.toBe('');
    // 理由: 設計書 §2.3 I183-T1 の定めに従い、.help-screen__anchor ルール内に他の宣言や空白差があっても検証できるよう部分一致(正規表現)で検査する
    expect(anchorRule).toMatch(
      /scroll-margin-top:\s*calc\(var\(--app-header-height,\s*0px\)\s*\+\s*0\.5rem\);/
    );
  });

  it('I183-T2: focus="engine" でマウントすると .help-screen に --app-header-height が 64px で設定される', () => {
    const { container } = render(
      <HelpView onBack={() => {}} onOpenLicense={() => {}} focus="engine" />
    );
    const root = container.querySelector<HTMLElement>('.help-screen');
    expect(root).not.toBeNull();
    expect(root?.style.getPropertyValue('--app-header-height')).toBe('64px');
  });

  it('I183-T3: focus="engine" でマウントすると scrollIntoView 実行時点で --app-header-height が 64px である', () => {
    render(
      <HelpView onBack={() => {}} onOpenLicense={() => {}} focus="engine" />
    );
    expect(scrollCalls).toEqual([
      {
        id: 'help-engine',
        arg: { block: 'start' },
        headerHeightVar: '64px'
      }
    ]);
  });

  it('I183-T4: ResizeObserver が .app-header を監視し、高さ変化で --app-header-height が 68px に追従する', () => {
    const { container } = render(
      <HelpView onBack={() => {}} onOpenLicense={() => {}} focus="engine" />
    );
    const root = container.querySelector<HTMLElement>('.help-screen');
    const header = container.querySelector<HTMLElement>('.app-header');
    expect(header).not.toBeNull();
    expect(observeMock).toHaveBeenCalledTimes(1);
    expect(observeMock).toHaveBeenCalledWith(header);

    headerHeight = 68;
    act(() => {
      resizeCallback?.([], {} as ResizeObserver);
    });
    expect(root?.style.getPropertyValue('--app-header-height')).toBe('68px');
  });

  it('I183-T5: アンマウントで ResizeObserver の disconnect が1回呼ばれる', () => {
    const { unmount } = render(
      <HelpView onBack={() => {}} onOpenLicense={() => {}} focus="engine" />
    );
    expect(disconnectMock).not.toHaveBeenCalled();
    unmount();
    expect(disconnectMock).toHaveBeenCalledTimes(1);
  });

  it('I183-T6: focus なしでマウントすると scrollIntoView は呼ばれない', () => {
    render(<HelpView onBack={() => {}} onOpenLicense={() => {}} />);
    expect(scrollCalls).toEqual([]);
  });
});
