// @vitest-environment happy-dom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SavePresetDialog } from './SavePresetDialog';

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

describe('I113: SavePresetDialog', () => {
  afterEach(() => {
    cleanup();
  });

  it('I113-SPD01: 入力欄の属性と名前バリデーション別のエラー文・保存ボタン状態を検証する', () => {
    const onSubmit = vi.fn();
    const { container, rerender } = render(
      <SavePresetDialog
        open={true}
        value=""
        onValueChange={() => {}}
        onSubmit={onSubmit}
        onCancel={() => {}}
        onClose={() => {}}
        onClosed={() => {}}
      />
    );

    const input = container.querySelector('input') as HTMLInputElement;
    const saveBtn = container.querySelector('md-filled-button') as
      | (HTMLElement & { disabled?: boolean })
      | null;

    expect(input.getAttribute('aria-label')).toBe('名前');
    expect(input.getAttribute('enterkeyhint')).toBe('done');
    expect(input.hasAttribute('autofocus')).toBe(true);

    // 空文字: エラー文なし、保存 disabled
    expect(container.querySelector('.settings-preset-save__error')).toBeNull();
    expect(saveBtn?.disabled).toBe(true);
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onSubmit).not.toHaveBeenCalled();

    // 空白のみ: エラー文なし、保存 disabled
    rerender(
      <SavePresetDialog
        open={true}
        value="   "
        onValueChange={() => {}}
        onSubmit={onSubmit}
        onCancel={() => {}}
        onClose={() => {}}
        onClosed={() => {}}
      />
    );
    expect(container.querySelector('.settings-preset-save__error')).toBeNull();
    expect(saveBtn?.disabled).toBe(true);

    // 21文字: 「20文字以内」、保存 disabled
    rerender(
      <SavePresetDialog
        open={true}
        value={'\u{1F004}'.repeat(21)}
        onValueChange={() => {}}
        onSubmit={onSubmit}
        onCancel={() => {}}
        onClose={() => {}}
        onClosed={() => {}}
      />
    );
    expect(
      container.querySelector('.settings-preset-save__error')?.textContent
    ).toBe('20文字以内');
    expect(saveBtn?.disabled).toBe(true);

    // 組み込み同名: エラー文あり、保存 disabled
    rerender(
      <SavePresetDialog
        open={true}
        value="ホロじゃんルール"
        onValueChange={() => {}}
        onSubmit={onSubmit}
        onCancel={() => {}}
        onClose={() => {}}
        onClosed={() => {}}
      />
    );
    expect(
      container.querySelector('.settings-preset-save__error')?.textContent
    ).toBe('組み込みのプリセットと同じ名前です');
    expect(saveBtn?.disabled).toBe(true);

    // 有効名(20文字): エラー文なし、保存有効、Enter で submit(IME 変換中は無効)
    rerender(
      <SavePresetDialog
        open={true}
        value={'\u{1F004}'.repeat(20)}
        onValueChange={() => {}}
        onSubmit={onSubmit}
        onCancel={() => {}}
        onClose={() => {}}
        onClosed={() => {}}
      />
    );
    expect(container.querySelector('.settings-preset-save__error')).toBeNull();
    expect(saveBtn?.disabled).toBe(false);

    fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.keyDown(input, { key: 'Enter', isComposing: false });
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
});
