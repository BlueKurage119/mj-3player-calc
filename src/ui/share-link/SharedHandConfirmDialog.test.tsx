// @vitest-environment happy-dom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import SharedHandConfirmDialog from './SharedHandConfirmDialog';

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

describe('Issue #215: SharedHandConfirmDialog', () => {
  afterEach(() => {
    cleanup();
  });

  it('見出し・本文・ボタンの文言と、開く/キャンセル/close(Esc・背景)の対応', () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    const { container } = render(
      <SharedHandConfirmDialog onConfirm={onConfirm} onCancel={onCancel} />
    );
    expect(container.querySelector('[slot="headline"]')?.textContent).toBe(
      '共有された牌姿を開きますか'
    );
    expect(container.querySelector('[slot="content"]')?.textContent).toBe(
      '入力中の内容は置き換わります'
    );
    const buttons = [...container.querySelectorAll('md-text-button')];
    expect(buttons.map(b => b.textContent)).toEqual(['キャンセル', '開く']);

    fireEvent.click(buttons[1] as Element);
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();

    fireEvent.click(buttons[0] as Element);
    expect(onCancel).toHaveBeenCalledTimes(1);

    container.querySelector('md-dialog')?.dispatchEvent(new Event('close'));
    expect(onCancel).toHaveBeenCalledTimes(2);
  });
});
