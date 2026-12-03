// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createDefaultRule } from '../../core/rule';
import { HOLOJAN_RULE } from '../../core/rule-preset';
import type { UserPreset } from '../../core/user-presets';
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

  it('I197-preset-menu: ボタン押下で md-menu が開き4項目(組み込み2件+保存+削除)が表示され、同値・別値ともに onApplyPreset が呼ばれる', () => {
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

    // 項目が組み込み2件 +「現在のルールを保存…」+「プリセットを削除…」の4つ(「カスタム」なし)
    const items = [
      ...container.querySelectorAll('md-menu-item')
    ] as (HTMLElement & {
      disabled?: boolean;
    })[];
    expect(items).toHaveLength(4);
    expect(items.map(i => i.textContent?.trim())).toEqual([
      '雀魂・一番街ルール',
      'ホロじゃんルール',
      '現在のルールを保存…',
      'プリセットを削除…'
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

  it('I113-menu-items: 利用者プリセット名の状態表示、区切り線の数、保存・削除の disabled 条件を検証する', () => {
    const defaultRule = createDefaultRule();
    const redZero = { ...defaultRule, red: 0 as const };
    const kuitanOff = { ...defaultRule, kuitan: false };
    const userPresets: UserPreset[] = [
      { name: '家ルール', rule: redZero },
      { name: '大会用', rule: kuitanOff }
    ];

    // 0件のとき: 区切り1つ、両末尾項目 disabled
    const { container, rerender } = render(
      <PresetRow
        rule={{ ...defaultRule, ippatsu: false }}
        onApplyPreset={() => {}}
        userPresets={[]}
      />
    );
    expect(
      container.querySelector('.settings-preset-row__label')?.textContent
    ).toBe('カスタム');
    expect(container.querySelectorAll('md-divider')).toHaveLength(1);
    const itemsZero = [
      ...container.querySelectorAll('md-menu-item')
    ] as (HTMLElement & { disabled?: boolean })[];
    expect(itemsZero[2]?.disabled).toBe(false);
    expect(itemsZero[3]?.disabled).toBe(true);

    // 1件以上のとき: 一致すると利用者プリセット名、区切り2つ、一致中は保存 disabled、削除は有効
    rerender(
      <PresetRow
        rule={redZero}
        onApplyPreset={() => {}}
        userPresets={userPresets}
      />
    );
    expect(
      container.querySelector('.settings-preset-row__label')?.textContent
    ).toBe('家ルール');
    expect(container.querySelectorAll('md-divider')).toHaveLength(2);
    const itemsWithUser = [
      ...container.querySelectorAll('md-menu-item')
    ] as (HTMLElement & { disabled?: boolean })[];
    expect(itemsWithUser.map(i => i.textContent?.trim())).toEqual([
      '雀魂・一番街ルール',
      'ホロじゃんルール',
      '家ルール',
      '大会用',
      '現在のルールを保存…',
      'プリセットを削除…'
    ]);
    expect(itemsWithUser[4]?.disabled).toBe(true);
    expect(itemsWithUser[5]?.disabled).toBe(false);

    // 10件到達時はカスタム状態でも保存 disabled
    const tenPresets: UserPreset[] = Array.from({ length: 10 }, (_, i) => ({
      name: `P${i}`,
      rule: { ...defaultRule, honbaPoint: (i + 1) * 200 }
    }));
    rerender(
      <PresetRow
        rule={{ ...defaultRule, ippatsu: false }}
        onApplyPreset={() => {}}
        userPresets={tenPresets}
      />
    );
    const itemsFull = [
      ...container.querySelectorAll('md-menu-item')
    ] as (HTMLElement & { disabled?: boolean })[];
    expect(itemsFull[itemsFull.length - 2]?.disabled).toBe(true);
    expect(itemsFull[itemsFull.length - 1]?.disabled).toBe(false);
  });

  it('I113-dialog-flow: md-dialog の close/closed 順序に従い新規保存・上書き確認・フォーカス戻しが動く', () => {
    const customRule = { ...createDefaultRule(), red: 0 as const };
    const existing: UserPreset[] = [
      { name: '家ルール', rule: { ...createDefaultRule(), kuitan: false } }
    ];
    const onSaveUserPreset = vi.fn();

    const { container } = render(
      <PresetRow
        rule={customRule}
        onApplyPreset={() => {}}
        userPresets={existing}
        onSaveUserPreset={onSaveUserPreset}
      />
    );

    const anchorBtn = container.querySelector(
      'button.settings-preset-row__menu-btn'
    ) as HTMLButtonElement;
    const focusSpy = vi.spyOn(anchorBtn, 'focus');

    const dialogs = [
      ...container.querySelectorAll('md-dialog')
    ] as (HTMLElement & { open: boolean })[];
    const [saveDialog, overwriteDialog, deleteDialog] = dialogs;
    expect(dialogs).toHaveLength(3);
    if (!saveDialog || !overwriteDialog || !deleteDialog) return;

    // 「現在のルールを保存…」選択で保存ダイアログが開く
    const saveMenuItem = [...container.querySelectorAll('md-menu-item')].find(
      el => el.textContent?.trim() === '現在のルールを保存…'
    );
    act(() => {
      saveMenuItem?.dispatchEvent(
        new CustomEvent('close-menu', {
          detail: { reason: { kind: 'click-selection' } }
        })
      );
    });
    expect(saveDialog.open).toBe(true);
    expect(overwriteDialog.open).toBe(false);
    expect(deleteDialog.open).toBe(false);

    // 既存と同名を入力して「保存」→ open が false になるが、closed まで上書き確認は開かない
    const input = saveDialog.querySelector('input') as HTMLInputElement;
    fireEvent.change(input, { target: { value: ' 家ルール ' } });
    const saveBtn = [
      ...saveDialog.querySelectorAll('md-filled-button')
    ][0] as HTMLElement;
    fireEvent.click(saveBtn);

    expect(saveDialog.open).toBe(false);
    expect(overwriteDialog.open).toBe(false);
    expect(onSaveUserPreset).not.toHaveBeenCalled();

    // closed 発火で上書き確認が開く
    act(() => {
      saveDialog.dispatchEvent(new Event('closed'));
    });
    expect(overwriteDialog.open).toBe(true);
    expect(overwriteDialog.textContent).toContain(
      '「家ルール」を上書きしますか'
    );

    // 上書き確認で Escape(close イベント)→ close 単体では open は変わらず、closed で保存ダイアログに戻る
    act(() => {
      overwriteDialog.dispatchEvent(new Event('close'));
    });
    expect(overwriteDialog.open).toBe(true);
    expect(saveDialog.open).toBe(false);

    act(() => {
      overwriteDialog.dispatchEvent(new Event('closed'));
    });
    expect(overwriteDialog.open).toBe(false);
    expect(saveDialog.open).toBe(true);
    expect(input.value).toBe(' 家ルール ');

    // もう一度「保存」→ closed → 上書き確認で「上書き」→ closed で保存・フォーカス戻り
    fireEvent.click(saveBtn);
    act(() => {
      saveDialog.dispatchEvent(new Event('closed'));
    });
    expect(overwriteDialog.open).toBe(true);

    const overwriteBtn = overwriteDialog.querySelector(
      'md-filled-button'
    ) as HTMLElement;
    fireEvent.click(overwriteBtn);
    expect(onSaveUserPreset).toHaveBeenCalledTimes(1);
    expect(onSaveUserPreset).toHaveBeenCalledWith('家ルール');
    expect(overwriteDialog.open).toBe(false);
    expect(focusSpy).not.toHaveBeenCalled();

    act(() => {
      overwriteDialog.dispatchEvent(new Event('closed'));
    });
    expect(focusSpy).toHaveBeenCalledTimes(1);
  });

  it('I113-delete-dialog-flow: 削除用ダイアログの close/closed で選択削除とフォーカス戻しが動く', () => {
    const presets: UserPreset[] = [
      { name: '家ルール', rule: { ...createDefaultRule(), red: 0 } },
      { name: '大会用', rule: { ...createDefaultRule(), kuitan: false } }
    ];
    const onRemoveUserPresets = vi.fn();

    const { container } = render(
      <PresetRow
        rule={createDefaultRule()}
        onApplyPreset={() => {}}
        userPresets={presets}
        onRemoveUserPresets={onRemoveUserPresets}
      />
    );

    const anchorBtn = container.querySelector(
      'button.settings-preset-row__menu-btn'
    ) as HTMLButtonElement;
    const focusSpy = vi.spyOn(anchorBtn, 'focus');

    const deleteDialog = container.querySelectorAll('md-dialog')[2] as
      | (HTMLElement & { open: boolean })
      | undefined;
    expect(deleteDialog).toBeDefined();
    if (!deleteDialog) return;

    const deleteMenuItem = [...container.querySelectorAll('md-menu-item')].find(
      el => el.textContent?.trim() === 'プリセットを削除…'
    );
    act(() => {
      deleteMenuItem?.dispatchEvent(
        new CustomEvent('close-menu', {
          detail: { reason: { kind: 'click-selection' } }
        })
      );
    });
    expect(deleteDialog.open).toBe(true);

    // Escape (close) 単体では open は変わらず、closed で閉じてボタンへフォーカスが戻る
    act(() => {
      deleteDialog.dispatchEvent(new Event('close'));
    });
    expect(deleteDialog.open).toBe(true);

    act(() => {
      deleteDialog.dispatchEvent(new Event('closed'));
    });
    expect(deleteDialog.open).toBe(false);
    expect(onRemoveUserPresets).not.toHaveBeenCalled();
    expect(focusSpy).toHaveBeenCalledTimes(1);
  });
});
