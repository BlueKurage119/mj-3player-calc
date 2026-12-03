// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createDefaultRule } from '../../core/rule';
import type { UserPreset } from '../../core/user-presets';
import { DeletePresetDialog } from './DeletePresetDialog';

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

describe('I113: DeletePresetDialog', () => {
  afterEach(() => {
    cleanup();
  });

  const baseRule = createDefaultRule();
  const presets: UserPreset[] = [
    { name: '家ルール', rule: { ...baseRule, red: 0 } },
    { name: '大会用', rule: { ...baseRule, kuitan: false } },
    { name: '練習用', rule: { ...baseRule, ippatsu: false } }
  ];

  it('I113-DPD01: 保存順で行が並び、label htmlFor と md-checkbox の id が一致し、初期状態は全件未選択・削除 disabled', () => {
    const { container } = render(
      <DeletePresetDialog
        open={true}
        presets={presets}
        onDelete={() => {}}
        onCancel={() => {}}
        onClose={() => {}}
        onClosed={() => {}}
      />
    );

    const labels = [
      ...container.querySelectorAll('label.settings-dialog-option')
    ];
    expect(labels).toHaveLength(3);
    expect(
      labels.map(
        label =>
          label.querySelector('.settings-preset-delete__name')?.textContent
      )
    ).toEqual(['家ルール', '大会用', '練習用']);

    const ids = new Set<string>();
    labels.forEach((label, idx) => {
      const htmlFor = label.getAttribute('for');
      const checkbox = label.querySelector('md-checkbox') as
        | (HTMLElement & { checked: boolean })
        | null;
      expect(htmlFor).toBeTruthy();
      expect(checkbox?.getAttribute('id')).toBe(htmlFor);
      expect(checkbox?.getAttribute('aria-label')).toBe(presets[idx]?.name);
      expect(checkbox?.checked).toBe(false);
      if (htmlFor) ids.add(htmlFor);
    });
    expect(ids.size).toBe(3);

    const deleteBtn = container.querySelector(
      '.settings-preset-delete__confirm'
    ) as (HTMLElement & { disabled?: boolean }) | null;
    expect(deleteBtn?.disabled).toBe(true);
  });

  it('I113-DPD02: checkbox の change で選択が切り替わり、保存順で onDelete が呼ばれる', () => {
    const onDelete = vi.fn();
    const { container } = render(
      <DeletePresetDialog
        open={true}
        presets={presets}
        onDelete={onDelete}
        onCancel={() => {}}
        onClose={() => {}}
        onClosed={() => {}}
      />
    );

    const checkboxes = [
      ...container.querySelectorAll('md-checkbox')
    ] as (HTMLElement & { checked: boolean })[];
    const deleteBtn = container.querySelector(
      '.settings-preset-delete__confirm'
    ) as (HTMLElement & { disabled?: boolean }) | null;
    expect(deleteBtn).not.toBeNull();
    if (!deleteBtn) return;

    // 逆順に 3番目 → 1番目 を選択しても保存順で渡る
    const third = checkboxes[2];
    const first = checkboxes[0];
    expect(third).toBeDefined();
    expect(first).toBeDefined();
    if (!third || !first) return;

    act(() => {
      third.checked = true;
      third.dispatchEvent(new Event('change'));
    });
    expect(deleteBtn.disabled).toBe(false);

    act(() => {
      first.checked = true;
      first.dispatchEvent(new Event('change'));
    });

    fireEvent.click(deleteBtn);
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onDelete).toHaveBeenCalledWith(['家ルール', '練習用']);
  });

  it('I113-DPD03: キャンセルで onCancel が呼ばれ、再オープン時は全件未選択に戻る', () => {
    const onDelete = vi.fn();
    const onCancel = vi.fn();
    const { container, rerender } = render(
      <DeletePresetDialog
        open={true}
        presets={presets}
        onDelete={onDelete}
        onCancel={onCancel}
        onClose={() => {}}
        onClosed={() => {}}
      />
    );

    const checkboxes = [
      ...container.querySelectorAll('md-checkbox')
    ] as (HTMLElement & { checked: boolean })[];
    const first = checkboxes[0];
    if (!first) return;
    act(() => {
      first.checked = true;
      first.dispatchEvent(new Event('change'));
    });
    expect(first.checked).toBe(true);

    const cancelBtn = container.querySelectorAll(
      'md-text-button'
    )[1] as HTMLElement;
    fireEvent.click(cancelBtn);
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onDelete).not.toHaveBeenCalled();

    // 閉じて再度開くと未選択に戻る
    rerender(
      <DeletePresetDialog
        open={false}
        presets={presets}
        onDelete={onDelete}
        onCancel={onCancel}
        onClose={() => {}}
        onClosed={() => {}}
      />
    );
    rerender(
      <DeletePresetDialog
        open={true}
        presets={presets}
        onDelete={onDelete}
        onCancel={onCancel}
        onClose={() => {}}
        onClosed={() => {}}
      />
    );
    for (const cb of checkboxes) {
      expect(cb.checked).toBe(false);
    }
    const deleteBtn = container.querySelector(
      '.settings-preset-delete__confirm'
    ) as (HTMLElement & { disabled?: boolean }) | null;
    expect(deleteBtn?.disabled).toBe(true);
  });

  it('I113-DPD04: actions は「削除する」(text・confirm クラス)→「キャンセル」の順', () => {
    const { container } = render(
      <DeletePresetDialog
        open={true}
        presets={presets}
        onDelete={() => {}}
        onCancel={() => {}}
        onClose={() => {}}
        onClosed={() => {}}
      />
    );
    const buttons = [...container.querySelectorAll('md-text-button')];
    expect(buttons).toHaveLength(2);
    expect(buttons[0]?.className).toContain('settings-preset-delete__confirm');
    expect(buttons[0]?.textContent).toContain('削除する');
    expect(buttons[1]?.textContent).toContain('キャンセル');
    expect(container.querySelector('md-filled-button')).toBeNull();
  });
});
