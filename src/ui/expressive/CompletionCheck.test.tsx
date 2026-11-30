// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CompletionCheck } from './index';

const css = readFileSync(
  path.resolve(__dirname, 'completion-check.css'),
  'utf8'
);

const noop = () => {};

describe('自作 CompletionCheck (Issue #162)', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('162-C1: renderToStaticMarkup で必要なクラス・属性・SVG 幾何を含み、role を含まない', () => {
    const html = renderToStaticMarkup(<CompletionCheck onDone={noop} />);
    // 意図的アサーション: SSR 出力 HTML に必要なルート属性・SVG 幾何・クラスが含まれることを個別に検証
    expect(html).toContain('class="completion-check"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('viewBox="0 0 48 48"');
    expect(html).toContain('class="completion-check__ring"');
    expect(html).toContain('r="18"');
    expect(html).toContain('class="completion-check__mark"');
    expect(html).toContain('points="15 24.5 21.5 31 33 18"');
    expect(html).not.toContain('role=');
  });

  it('162-C2: ルートの completion-check-hold の animationend で onDone が最大1回呼ばれ、子要素の animationend では呼ばれない', () => {
    const onDone = vi.fn();
    const { container } = render(<CompletionCheck onDone={onDone} />);
    const root = container.querySelector('.completion-check');
    const ring = container.querySelector('.completion-check__ring');
    expect(root).not.toBeNull();
    expect(ring).not.toBeNull();
    if (!root || !ring) return;

    fireEvent.animationEnd(ring, { animationName: 'completion-check-ring' });
    expect(onDone).toHaveBeenCalledTimes(0);

    fireEvent.animationEnd(root, { animationName: 'completion-check-hold' });
    expect(onDone).toHaveBeenCalledTimes(1);

    fireEvent.animationEnd(root, { animationName: 'completion-check-hold' });
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('162-C3: completion-check.css は MD3 トークンのみを使い、定義1か所・keyframes・reduced-motion を満たし、直書きや d: path() がない', () => {
    // 意図的アサーション: CSS ソース内のトークン・定義数・keyframes・reduced-motion・禁止記法を検証
    expect(css).toContain('--md-sys-color-primary');
    expect(css.match(/--completion-check-hold:/g)?.length).toBe(1);
    expect(css).toContain(
      '--completion-check-hold: var(--md-sys-motion-duration-extra-long4);'
    );
    expect(css).toContain('@keyframes completion-check-ring');
    expect(css).toContain('@keyframes completion-check-mark');
    expect(css).toContain('@keyframes completion-check-hold');
    expect(css).toContain('stroke-dashoffset');
    expect(css).toMatch(
      /@keyframes completion-check-ring\s*\{[\s\S]*?0%\s*\{[^}]*opacity:\s*0/
    );
    expect(css).toMatch(
      /@keyframes completion-check-mark\s*\{[\s\S]*?0%\s*\{[^}]*opacity:\s*0/
    );
    expect(css).toContain('animation-fill-mode: backwards');
    expect(css).toMatch(
      /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*animation:\s*none/
    );
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(css).not.toMatch(/rgb\(/);
    expect(css).not.toMatch(/[0-9]px/);
    expect(css).not.toMatch(/[0-9]ms/);
    expect(css).not.toContain('cubic-bezier');
    expect(css).not.toContain('d: path(');
  });

  it('162-C4: 予備タイマーは getComputedStyle の animationDuration の2倍で発火し、アンマウントや animationend 先着で解除され、0s や空文字では張られない', () => {
    vi.useFakeTimers();
    try {
      const spyDuration = (animationDuration: string) =>
        vi.spyOn(window, 'getComputedStyle').mockReturnValue({
          animationDuration
        } as CSSStyleDeclaration);

      // "1s" -> 2000ms
      const spy1s = spyDuration('1s');
      const onDone1s = vi.fn();
      const view1s = render(<CompletionCheck onDone={onDone1s} />);
      act(() => {
        vi.advanceTimersByTime(1999);
      });
      expect(onDone1s).toHaveBeenCalledTimes(0);
      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(onDone1s).toHaveBeenCalledTimes(1);
      view1s.unmount();
      spy1s.mockRestore();

      // "800ms" -> 1600ms
      const spy800 = spyDuration('800ms');
      const onDone800 = vi.fn();
      const view800 = render(<CompletionCheck onDone={onDone800} />);
      act(() => {
        vi.advanceTimersByTime(1599);
      });
      expect(onDone800).toHaveBeenCalledTimes(0);
      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(onDone800).toHaveBeenCalledTimes(1);
      view800.unmount();
      spy800.mockRestore();

      // "0.8s" -> 1600ms
      const spyPoint8s = spyDuration('0.8s');
      const onDonePoint8s = vi.fn();
      const viewPoint8s = render(<CompletionCheck onDone={onDonePoint8s} />);
      act(() => {
        vi.advanceTimersByTime(1599);
      });
      expect(onDonePoint8s).toHaveBeenCalledTimes(0);
      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(onDonePoint8s).toHaveBeenCalledTimes(1);
      viewPoint8s.unmount();
      spyPoint8s.mockRestore();

      // アンマウントでタイマー解除
      const spyUnmount = spyDuration('1s');
      const onDoneUnmount = vi.fn();
      const viewUnmount = render(<CompletionCheck onDone={onDoneUnmount} />);
      act(() => {
        vi.advanceTimersByTime(1000);
      });
      viewUnmount.unmount();
      expect(vi.getTimerCount()).toBe(0);
      act(() => {
        vi.advanceTimersByTime(2000);
      });
      expect(onDoneUnmount).toHaveBeenCalledTimes(0);
      spyUnmount.mockRestore();

      // animationend 先着で1回のみ呼ばれ、2000ms 経過後も1回のまま
      const spyFirst = spyDuration('1s');
      const onDoneFirst = vi.fn();
      const viewFirst = render(<CompletionCheck onDone={onDoneFirst} />);
      const rootFirst = viewFirst.container.querySelector('.completion-check');
      expect(rootFirst).not.toBeNull();
      if (rootFirst) {
        fireEvent.animationEnd(rootFirst, {
          animationName: 'completion-check-hold'
        });
      }
      expect(onDoneFirst).toHaveBeenCalledTimes(1);
      act(() => {
        vi.advanceTimersByTime(2000);
      });
      expect(onDoneFirst).toHaveBeenCalledTimes(1);
      viewFirst.unmount();
      spyFirst.mockRestore();

      // "0s" と "" はタイマーを張らない
      const spyZero = spyDuration('0s');
      const viewZero = render(<CompletionCheck onDone={noop} />);
      expect(vi.getTimerCount()).toBe(0);
      viewZero.unmount();
      spyZero.mockRestore();

      const spyEmpty = spyDuration('');
      const viewEmpty = render(<CompletionCheck onDone={noop} />);
      expect(vi.getTimerCount()).toBe(0);
      viewEmpty.unmount();
      spyEmpty.mockRestore();
    } finally {
      vi.useRealTimers();
    }
  });
});
