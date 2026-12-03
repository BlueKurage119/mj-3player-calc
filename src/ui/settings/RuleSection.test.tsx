// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createDefaultRule } from '../../core/rule';
import { HOLOJAN_RULE } from '../../core/rule-preset';
import { HelpTooltipScope } from './HelpTooltip';
import { RuleSection } from './RuleSection';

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

describe('D6-RuleSection (§4.1〜§4.3)', () => {
  afterEach(() => {
    cleanup();
  });
  const defaultRule = createDefaultRule();

  it('D6-RuleSection-basic-and-preset: 基本5項目とプリセット行の初期表示 (雀魂・一番街ルール・プリセットメニューボタン)', () => {
    const html = renderToStaticMarkup(
      <HelpTooltipScope>
        <RuleSection
          rule={defaultRule}
          initialOpen={false}
          onApplyPreset={() => {}}
          onRuleValueChange={() => {}}
        />
      </HelpTooltipScope>
    );

    // 理由: プリセット行に「雀魂・一番街ルール」が表示されることを検証するため
    expect(html.includes('雀魂・一番街ルール')).toBe(true);

    // 理由: 右に aria-haspopup="menu" で文字「プリセット」のボタンがあり、旧「段位戦ルールに戻す」ボタンが無いことを検証するため
    expect(/<button[^>]*aria-haspopup="menu"[^>]*>プリセット/.test(html)).toBe(
      true
    );
    expect(html.includes('段位戦ルールに戻す')).toBe(false);

    // 理由: 基本5項目のラベルが含まれることを検証するため
    expect(html.includes('aria-label="赤ドラ"')).toBe(true);
    expect(html.includes('喰い断')).toBe(true);
    expect(html.includes('一発')).toBe(true);
    expect(html.includes('aria-label="北の扱い"')).toBe(true);
    expect(html.includes('ツモ損')).toBe(true);

    // 理由: 既定値(変更なし)の場合、詳細設定の副テキストが出力されないことを検証するため
    expect(html.includes('settings-accordion__summary-subtext')).toBe(false);
  });

  it('D6-RuleSection-custom-preset: ルール変更時にカスタム表示、HOLOJAN_RULE でホロじゃんルール表示になる', () => {
    const customRule = { ...defaultRule, kuitan: false };
    const htmlCustom = renderToStaticMarkup(
      <HelpTooltipScope>
        <RuleSection
          rule={customRule}
          initialOpen={false}
          onApplyPreset={() => {}}
          onRuleValueChange={() => {}}
        />
      </HelpTooltipScope>
    );

    // 理由: 「カスタム」が表示され、「段位戦ルールに戻す」ボタンが無いことを検証するため
    expect(htmlCustom.includes('カスタム')).toBe(true);
    expect(htmlCustom.includes('段位戦ルールに戻す')).toBe(false);

    const htmlHolojan = renderToStaticMarkup(
      <HelpTooltipScope>
        <RuleSection
          rule={HOLOJAN_RULE}
          initialOpen={false}
          onApplyPreset={() => {}}
          onRuleValueChange={() => {}}
        />
      </HelpTooltipScope>
    );

    // 理由: HOLOJAN_RULE で「ホロじゃんルール」が表示されることを検証するため
    expect(htmlHolojan.includes('ホロじゃんルール')).toBe(true);
  });

  it('D6-RuleSection-summary-subtext: 閉時の副テキストの出し分け (変更2件・5件)', () => {
    // 2件変更: honbaPoint, accumlatedYakuman
    const rule2 = {
      ...defaultRule,
      honbaPoint: 400,
      accumlatedYakuman: false
    };
    const html2 = renderToStaticMarkup(
      <HelpTooltipScope>
        <RuleSection
          rule={rule2}
          initialOpen={false}
          onApplyPreset={() => {}}
          onRuleValueChange={() => {}}
        />
      </HelpTooltipScope>
    );
    // 理由: 2件変更時に「積み棒・数え役満」が副テキストとして表示されることを検証するため
    expect(html2.includes('積み棒・数え役満')).toBe(true);

    // 5件変更: honbaPoint, depositPoint, accumlatedYakuman, multipleYakuman, openRiichi
    const rule5 = {
      ...defaultRule,
      honbaPoint: 400,
      depositPoint: 2000,
      accumlatedYakuman: false,
      multipleYakuman: false,
      openRiichi: true
    };
    const html5 = renderToStaticMarkup(
      <HelpTooltipScope>
        <RuleSection
          rule={rule5}
          initialOpen={false}
          onApplyPreset={() => {}}
          onRuleValueChange={() => {}}
        />
      </HelpTooltipScope>
    );
    // 理由: 5件変更時に「積み棒・供託・数え役満ほか2件」が副テキストとして表示されることを検証するため
    expect(html5.includes('積み棒・供託・数え役満ほか2件')).toBe(true);
  });

  it('D6-RuleSection-open-accordion: 開時にダブル役満スイッチ1項目が出力され旧4項目と子見出しが無く、helpが8項目のみ出力される', () => {
    const html = renderToStaticMarkup(
      <HelpTooltipScope>
        <RuleSection
          rule={defaultRule}
          initialOpen={true}
          onApplyPreset={() => {}}
          onRuleValueChange={() => {}}
        />
      </HelpTooltipScope>
    );

    // 理由: アコーディオン開時には副テキストが表示されないことを検証するため
    expect(html.includes('settings-accordion__summary-subtext')).toBe(false);

    // 理由: ダブル役満が1つのスイッチ項目になり、旧4項目のスイッチと子セクション見出し・補足が出力されないことを検証するため
    expect(html.includes('aria-label="ダブル役満"')).toBe(true);
    expect(html.includes('ダブル役満</h4>')).toBe(false);
    expect(html.includes('オフのときはシングル役満')).toBe(false);
    for (const oldLabel of [
      '国士無双十三面待ち',
      '四暗刻単騎',
      '大四喜',
      '純正九蓮宝燈'
    ]) {
      expect(html.includes(`aria-label="${oldLabel}"`)).toBe(false);
      expect(
        html.includes(`<span class="settings-row__label">${oldLabel}</span>`)
      ).toBe(false);
    }

    // 理由: ローカル役が aria-haspopup="dialog" のダイアログ行で現在値「なし」であり、スイッチでは出ないことを検証するため
    expect(/<md-switch[^>]*aria-label="ローカル役"/.test(html)).toBe(false);
    expect(
      /<button[^>]*aria-haspopup="dialog"[^>]*>[\s\S]*?<span class="settings-row__label">ローカル役<\/span>[\s\S]*?<span>なし<\/span>/.test(
        html
      )
    ).toBe(true);

    // 理由: help ツールチップが仕様の9項目 (赤ドラ・北の扱い・積み棒・供託・切り上げ満貫・役満の複合・ダブル役満・天和時のダブル役満・オープン立直) のみ出力されることを検証するため
    const helpMatches = html.match(/id="help-[^"]+"/g) ?? [];
    expect(helpMatches).toHaveLength(9);
    expect(html.includes('id="help-tsumoLoss"')).toBe(false);
    expect(html.includes('id="help-localYakuSet"')).toBe(false);
    expect(html.includes('id="help-north"')).toBe(true);
    expect(html.includes('id="help-openRiichi"')).toBe(true);
    expect(html.includes('id="help-roundedMangan"')).toBe(true);
    expect(html.includes('id="help-multipleYakuman"')).toBe(true);
    expect(html.includes('id="help-doubleYakuman"')).toBe(true);
    expect(html.includes('id="help-tenhoDoubleYakuman"')).toBe(true);
    expect(html.includes('id="help-honbaPoint"')).toBe(true);
    expect(html.includes('id="help-depositPoint"')).toBe(true);
    expect(html.includes('id="help-red"')).toBe(true);

    // 理由: 連風牌の雀頭には help が無いことを検証するため
    expect(html.includes('id="help-doubleWindFu"')).toBe(false);
  });

  it('I197-RuleSection-localYakuSet-dialog: ローカル役ダイアログでホロじゃんを選ぶと localYakuSet が holojan になる', () => {
    const onRuleValueChange = vi.fn();
    const { container } = render(
      <HelpTooltipScope>
        <RuleSection
          rule={defaultRule}
          initialOpen={true}
          onApplyPreset={() => {}}
          onRuleValueChange={onRuleValueChange}
        />
      </HelpTooltipScope>
    );

    const radios = [
      ...container.querySelectorAll(
        'div[role="radiogroup"][aria-label="ローカル役"] md-radio'
      )
    ] as (HTMLElement & { checked: boolean; value: string })[];
    expect(radios).toHaveLength(3);

    const holojanRadio = radios.find(r => r.value === 'holojan');
    expect(holojanRadio).toBeDefined();
    if (!holojanRadio) return;

    holojanRadio.checked = true;
    holojanRadio.dispatchEvent(new Event('change'));
    expect(onRuleValueChange).toHaveBeenCalledWith('localYakuSet', 'holojan');
  });

  it('D6-RuleSection-choice-buttons: 赤ドラ・北の扱い・連風牌の雀頭はボタン群、ツモ損・ローカル役は現在値つきのダイアログ行で出力される', () => {
    const html = renderToStaticMarkup(
      <HelpTooltipScope>
        <RuleSection
          rule={{ ...defaultRule, tsumoLoss: 'north-split' }}
          initialOpen={true}
          onApplyPreset={() => {}}
          onRuleValueChange={() => {}}
        />
      </HelpTooltipScope>
    );

    // 理由: Select をやめ、選択肢が ConnectedButtonGroup (radiogroup) で出力されることを検証するため
    expect(html.includes('<md-outlined-select')).toBe(false);
    for (const label of ['赤ドラ', '北の扱い', '連風牌の雀頭']) {
      expect(html.includes(`role="radiogroup" aria-label="${label}"`)).toBe(
        true
      );
    }
    expect(html.includes('>赤なし<')).toBe(true);
    expect(html.includes('>抜きドラ<')).toBe(true);
    expect(html.includes('>4符<')).toBe(true);

    // 理由: ツモ損・ローカル役は行全体のボタンで、現在値と aria-haspopup="dialog" を持つことを検証するため
    expect(html.includes('aria-haspopup="dialog"')).toBe(true);
    expect(html.includes('settings-row__value"><span>北家分折半</span>')).toBe(
      true
    );
    // 理由: ツモ損(3)・ローカル役(3)のラジオ群 (ダイアログ内) が説明つきで計6選択肢出力されることを検証するため
    expect(html.includes('role="radiogroup" aria-label="ツモ損"')).toBe(true);
    expect(html.includes('role="radiogroup" aria-label="ローカル役"')).toBe(
      true
    );
    expect(html.match(/<md-radio /g) ?? []).toHaveLength(6);
    expect(
      html.includes('北家の負担額を、ツモられた2人で折半して上乗せする')
    ).toBe(true);
  });

  it('D6-RuleSection-accordion-hidden: 閉のとき詳細領域に hidden が付き aria-expanded=false、開のとき付かず true', () => {
    const render = (initialOpen: boolean) =>
      renderToStaticMarkup(
        <HelpTooltipScope>
          <RuleSection
            rule={defaultRule}
            initialOpen={initialOpen}
            onApplyPreset={() => {}}
            onRuleValueChange={() => {}}
          />
        </HelpTooltipScope>
      );
    const region = (html: string) =>
      html.match(/<div[^>]*settings-accordion__content[^>]*>/)?.[0] ?? '';

    const closed = render(false);
    expect(/\shidden=""/.test(region(closed))).toBe(true);
    expect(closed.includes('aria-expanded="false"')).toBe(true);

    const opened = render(true);
    expect(/\shidden=""/.test(region(opened))).toBe(false);
    expect(opened.includes('aria-expanded="true"')).toBe(true);
  });

  it('D6-RuleSection-accordion-css: display を指定する .settings-accordion__content が [hidden] で非表示に上書きされる', () => {
    const css = readFileSync(path.resolve(__dirname, 'settings.css'), 'utf8');
    // 理由: hidden 属性が display:flex に負けて閉じても表示され続ける不具合を検知するため
    expect(
      /\.settings-accordion__content\[hidden\]\s*\{[^}]*display:\s*none/.test(
        css
      )
    ).toBe(true);
  });

  it('I198-RuleSection-tenhoDoubleYakuman-disabled: ダブル役満オフで2ボタンが無効表示・選択値維持・クリック無効になり、ヘルプは有効のまま', () => {
    const onRuleValueChange = vi.fn();
    const { container, rerender } = render(
      <HelpTooltipScope>
        <RuleSection
          rule={{
            ...defaultRule,
            doubleYakuman: false,
            tenhoDoubleYakuman: 'by-winning-tile'
          }}
          initialOpen={true}
          onApplyPreset={() => {}}
          onRuleValueChange={onRuleValueChange}
        />
      </HelpTooltipScope>
    );

    const group = container.querySelector(
      '[role="radiogroup"][aria-label="天和時のダブル役満"]'
    );
    expect(group).not.toBeNull();
    const buttons = Array.from(
      group?.querySelectorAll('button[role="radio"]') ?? []
    ) as HTMLButtonElement[];
    expect(buttons).toHaveLength(2);
    expect(buttons[0]?.textContent).toBe('最大解釈');
    expect(buttons[1]?.textContent).toBe('和了牌');
    expect(buttons[0]?.disabled).toBe(true);
    expect(buttons[1]?.disabled).toBe(true);
    expect(buttons[0]?.getAttribute('aria-checked')).toBe('false');
    expect(buttons[1]?.getAttribute('aria-checked')).toBe('true');

    buttons[0]?.click();
    expect(onRuleValueChange).not.toHaveBeenCalled();

    const row = group?.closest('.settings-row');
    const labelEl = row?.querySelector('.settings-row__label');
    expect(labelEl?.classList.contains('settings-row__label--disabled')).toBe(
      true
    );

    const helpBtn = row?.querySelector(
      'button[aria-describedby="help-tenhoDoubleYakuman"]'
    ) as HTMLButtonElement | null;
    expect(helpBtn).not.toBeNull();
    expect(helpBtn?.disabled).toBe(false);
    if (!helpBtn) return;
    fireEvent.click(helpBtn);
    const tooltip = row?.querySelector('#help-tenhoDoubleYakuman');
    expect(tooltip?.hasAttribute('hidden')).toBe(false);
    expect(tooltip?.textContent).toBe(
      '天和のとき、国士無双・九蓮宝燈・四暗刻を十三面待ち・純正・単騎とみなすかを選びます。「最大解釈」では最も高い読み方で計算します。「和了牌」では最後に入力した牌を和了牌として判別します。ダブル役満がオフのときは使いません。'
    );

    rerender(
      <HelpTooltipScope>
        <RuleSection
          rule={{
            ...defaultRule,
            doubleYakuman: true,
            tenhoDoubleYakuman: 'by-winning-tile'
          }}
          initialOpen={true}
          onApplyPreset={() => {}}
          onRuleValueChange={onRuleValueChange}
        />
      </HelpTooltipScope>
    );
    expect(buttons[0]?.disabled).toBe(false);
    expect(buttons[1]?.disabled).toBe(false);
    expect(buttons[1]?.getAttribute('aria-checked')).toBe('true');
    expect(labelEl?.classList.contains('settings-row__label--disabled')).toBe(
      false
    );

    buttons[0]?.click();
    expect(onRuleValueChange).toHaveBeenCalledWith(
      'tenhoDoubleYakuman',
      'always'
    );
  });
});
