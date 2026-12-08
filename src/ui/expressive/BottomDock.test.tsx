// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getSheetHeight } from '../screen/use-sheet-height';
import { BottomDock } from './index';

const css = readFileSync(path.resolve(__dirname, 'bottom-dock.css'), 'utf8');

const rootVar = (name: string): string =>
  document.documentElement.style.getPropertyValue(name);

describe('BottomDock (Issue #58 H18)', () => {
  let observerCallbacks: Array<() => void> = [];
  let mockHeight = 0;

  beforeEach(() => {
    observerCallbacks = [];
    mockHeight = 0;
    document.documentElement.style.removeProperty('--bottom-dock-height');
    document.documentElement.style.removeProperty('--sheet-height');
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(cb: () => void) {
          observerCallbacks.push(cb);
        }
        observe() {}
        disconnect() {}
      }
    );
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: HTMLElement) {
        const h = this.classList.contains('bottom-dock') ? mockHeight : 0;
        return { height: h } as DOMRect;
      }
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('C21e: 中身ありで --bottom-dock-height が正、空・アンマウントで 0px に戻る', () => {
    mockHeight = 56;
    const { rerender, unmount } = render(
      <BottomDock>
        <span>chip</span>
      </BottomDock>
    );
    expect(rootVar('--bottom-dock-height')).toBe('56px');

    mockHeight = 0;
    rerender(<BottomDock>{null}</BottomDock>);
    for (const cb of observerCallbacks) cb();
    expect(rootVar('--bottom-dock-height')).toBe('0px');

    mockHeight = 40;
    rerender(<BottomDock>x</BottomDock>);
    for (const cb of observerCallbacks) cb();
    expect(rootVar('--bottom-dock-height')).toBe('40px');

    unmount();
    expect(rootVar('--bottom-dock-height')).toBe('0px');
  });

  it('C21e: getSheetHeight は --sheet-height と --bottom-dock-height の和、--sheet-height を上書きしない', () => {
    document.documentElement.style.setProperty('--sheet-height', '300px');
    mockHeight = 50;
    render(<BottomDock>chip</BottomDock>);
    expect(rootVar('--sheet-height')).toBe('300px');
    expect(getSheetHeight()).toBe(350);
  });

  it('C21c: 中身ありのときだけ safe-area の padding-bottom が付く CSS 規則', () => {
    expect(css).toMatch(
      /\.bottom-dock:has\(> \*\)\s*\{[^}]*padding-bottom:\s*env\(safe-area-inset-bottom/
    );
    const base = css.match(/\.bottom-dock\s*\{[^}]*\}/)?.[0] ?? '';
    expect(base).not.toContain('padding-bottom');
    expect(base).toContain('bottom: 0');
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it('C21c: 空のとき子要素が無く、中身ありのとき子要素がある(:has の判定対象)', () => {
    const empty = render(<BottomDock>{null}</BottomDock>);
    expect(
      empty.container.querySelector('.bottom-dock')?.children
    ).toHaveLength(0);
    empty.unmount();
    const filled = render(
      <BottomDock>
        <div />
      </BottomDock>
    );
    expect(
      filled.container.querySelector('.bottom-dock')?.children
    ).toHaveLength(1);
  });
});
