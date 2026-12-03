// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createDefaultRule } from '../../core/rule';
import { HOLOJAN_RULE } from '../../core/rule-preset';
import { PresetRow } from './PresetRow';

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

describe('I197: プリセット行メニュー (PresetRow)', () => {
  afterEach(() => {
    cleanup();
  });

  it('I197-preset-menu: ボタン押下で md-menu が開き2項目のみ表示され、同値・別値ともに onApplyPreset が呼ばれる', () => {
    const onApplyPreset = vi.fn();
    const defaultRule = createDefaultRule();
    const { container } = render(
      <PresetRow rule={defaultRule} onApplyPreset={onApplyPreset} />
    );

    const btn = container.querySelector(
      'button.settings-preset-row__menu-btn'
    ) as HTMLButtonElement | null;
    expect(btn).not.toBeNull();
    if (!btn) return;

    const menu = container.querySelector('md-menu') as
      | (HTMLElement & { open: boolean })
      | null;
    expect(menu).not.toBeNull();
    if (!menu) return;

    expect(menu.open).toBe(false);

    // ボタン押下で md-menu が open になる
    fireEvent.click(btn);
    expect(menu.open).toBe(true);

    // 項目が「雀魂・一番街ルール」「ホロじゃんルール」の2つだけ(「カスタム」なし)
    const items = [...container.querySelectorAll('md-menu-item')];
    expect(items).toHaveLength(2);
    expect(items.map(i => i.textContent?.trim())).toEqual([
      '雀魂・一番街ルール',
      'ホロじゃんルール'
    ]);
    expect(container.textContent?.includes('カスタム')).toBe(false);

    // 「ホロじゃんルール」選択で onApplyPreset が HOLOJAN_RULE と等しいルールで1回呼ばれ閉じる
    const holojanItem = items[1];
    expect(holojanItem).toBeDefined();
    act(() => {
      holojanItem?.dispatchEvent(
        new CustomEvent('close-menu', {
          detail: { reason: { kind: 'click-selection' } }
        })
      );
    });
    expect(onApplyPreset).toHaveBeenCalledTimes(1);
    expect(onApplyPreset).toHaveBeenCalledWith(HOLOJAN_RULE);
    expect(menu.open).toBe(false);

    // メニューを再び開き、現在と同じ「雀魂・一番街ルール」を選んでも onApplyPreset が呼ばれる
    onApplyPreset.mockClear();
    fireEvent.click(btn);
    expect(menu.open).toBe(true);

    const rankedItem = items[0];
    expect(rankedItem).toBeDefined();
    act(() => {
      rankedItem?.dispatchEvent(
        new CustomEvent('close-menu', {
          detail: { reason: { kind: 'click-selection' } }
        })
      );
    });
    expect(onApplyPreset).toHaveBeenCalledTimes(1);
    expect(onApplyPreset).toHaveBeenCalledWith(defaultRule);
    expect(menu.open).toBe(false);
  });
});
