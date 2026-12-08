// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { type ActionChip, ActionChipBar } from './ActionChipBar';
import { BottomSheet } from './BottomSheet';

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

describe('D4-1: ActionChipBar (C20, C24)', () => {
  afterEach(() => {
    cleanup();
  });

  it('D4-1-C20: 汎用チップを描画し押下で各 onClick が呼ばれ、空なら何も描画しない', () => {
    const empty = render(<ActionChipBar aria-label="テスト" chips={[]} />);
    expect(empty.container.innerHTML).toBe('');
    empty.unmount();

    const onX = vi.fn();
    const onY = vi.fn();
    const chips: ActionChip[] = [
      { id: 'x', label: '操作X', 'aria-label': '操作X', onClick: onX },
      { id: 'y', label: '操作Y', 'aria-label': '操作Y', onClick: onY }
    ];

    const { container } = render(
      <ActionChipBar aria-label="汎用操作" chips={chips} />
    );
    const rendered = Array.from(container.querySelectorAll('md-assist-chip'));
    expect(rendered).toHaveLength(2);
    expect(rendered.map(el => el.getAttribute('aria-label'))).toEqual([
      '操作X',
      '操作Y'
    ]);

    fireEvent.click(rendered[0] as HTMLElement);
    expect(onX).toHaveBeenCalledTimes(1);
    expect(onY).toHaveBeenCalledTimes(0);

    fireEvent.click(rendered[1] as HTMLElement);
    expect(onX).toHaveBeenCalledTimes(1);
    expect(onY).toHaveBeenCalledTimes(1);
  });

  it('D4-1-C20-no-state: ActionChipBar.tsx は ../state を import していない', () => {
    const src = readFileSync(
      path.resolve(process.cwd(), 'src/ui/expressive/ActionChipBar.tsx'),
      'utf8'
    );
    const stateLines = src
      .split('\n')
      .filter(line => line.includes('import') && line.includes('state'));
    expect(stateLines).toEqual([]);
  });

  it('D4-1-C24: action-chip-bar.css と bottom-sheet.css に HEX カラー直書きが無い', () => {
    const hexPattern = /#[0-9a-fA-F]{3,8}\b/;
    const chipBarCss = readFileSync(
      path.resolve(process.cwd(), 'src/ui/expressive/action-chip-bar.css'),
      'utf8'
    );
    const sheetCss = readFileSync(
      path.resolve(process.cwd(), 'src/ui/expressive/bottom-sheet.css'),
      'utf8'
    );
    expect(hexPattern.test(chipBarCss)).toBe(false);
    expect(hexPattern.test(sheetCss)).toBe(false);
  });

  it('D4-1-C22: BottomSheet は accessory 未指定時に従来どおり描画し、指定時は開時のみ .bottom-sheet__accessory を描画する', () => {
    const withoutAcc = render(
      <BottomSheet open aria-label="テスト" onClose={() => {}}>
        中身
      </BottomSheet>
    );
    expect(
      withoutAcc.container.querySelector('.bottom-sheet__accessory')
    ).toBeNull();
    withoutAcc.unmount();

    const withAccOpen = render(
      <BottomSheet
        open
        aria-label="テスト"
        onClose={() => {}}
        accessory={<span data-testid="acc">チップ</span>}
      >
        中身
      </BottomSheet>
    );
    const accEl = withAccOpen.container.querySelector(
      '.bottom-sheet__accessory'
    );
    expect(accEl).not.toBeNull();
    expect(accEl?.textContent).toBe('チップ');
    withAccOpen.unmount();

    const withAccClosed = render(
      <BottomSheet
        open={false}
        aria-label="テスト"
        onClose={() => {}}
        accessory={<span data-testid="acc">チップ</span>}
      >
        中身
      </BottomSheet>
    );
    expect(
      withAccClosed.container.querySelector('.bottom-sheet__accessory')
        ?.textContent
    ).toBe('');
  });
});

describe('D4-1: --md-assist-chip-* の上書きはラッパー側に集約する', () => {
  it('D4-1-wrapper: expressive 配下の CSS/TSX は --md-assist-chip- を直接指定せず、ラッパー CSS が持つ', () => {
    const barCss = readFileSync(
      path.resolve(process.cwd(), 'src/ui/expressive/action-chip-bar.css'),
      'utf8'
    );
    const barTsx = readFileSync(
      path.resolve(process.cwd(), 'src/ui/expressive/ActionChipBar.tsx'),
      'utf8'
    );
    const wrapperCss = readFileSync(
      path.resolve(process.cwd(), 'src/ui/md/assist-chip.css'),
      'utf8'
    );
    expect(barCss).not.toContain('--md-assist-chip-');
    expect(barTsx).not.toContain('--md-assist-chip-');
    expect(wrapperCss).toContain('--md-assist-chip-container-height');
  });

  it('D4-1-wrapper-variant: variant="action" がラッパーのクラスを付け、アイコンのみなら icon-only も付く', () => {
    const { container } = render(
      <ActionChipBar
        aria-label="x"
        chips={[
          {
            id: 'a',
            label: '',
            'aria-label': 'ア',
            content: <i />,
            onClick() {}
          },
          { id: 'b', label: 'ラベル', 'aria-label': 'イ', onClick() {} }
        ]}
      />
    );
    const [a, b] = Array.from(container.querySelectorAll('md-assist-chip'));
    expect(a?.classList.contains('md-assist-chip--action')).toBe(true);
    expect(a?.classList.contains('md-assist-chip--icon-only')).toBe(true);
    expect(b?.classList.contains('md-assist-chip--action')).toBe(true);
    expect(b?.classList.contains('md-assist-chip--icon-only')).toBe(false);
  });
});
