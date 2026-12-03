import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_RULE, type Rule, compareRules, isValidRule } from './rule';
import {
  RULE_STORAGE_KEY,
  RULE_STORAGE_VERSION,
  type RuleStorage,
  loadRule,
  migrateV1Rule,
  migrateV2Rule,
  restoreRule,
  restoreStoredRule,
  saveRule,
  serializeRule,
  toStoredRule
} from './rule-storage';

/** 全項目を所定値以外に変えたルール */
const createCustomRule = (): Rule => ({
  red: 2,
  honbaPoint: 400,
  depositPoint: 500,
  ippatsu: false,
  kuitan: false,
  roundedMangan: true,
  doubleWindFu: 2,
  accumlatedYakuman: false,
  multipleYakuman: false,
  doubleYakuman: false,
  tenhoDoubleYakuman: 'by-winning-tile',
  north: 'yakuhai',
  tsumoLoss: 'north-split',
  localYakuSet: 'ichibangai',
  openRiichi: true
});

describe('ルールの保存と版管理 (B2-S01〜S12)', () => {
  it('B2-S01: 往復シリアライズと復元', () => {
    const custom = createCustomRule();
    const serialized = serializeRule(custom);
    const restored = restoreRule(serialized);

    expect(compareRules(restored.rule, custom)).toBe(true);
    expect(restored.issues).toEqual([]);
    expect(restored.reset).toBe(false);
    expect(restored.resetReason).toBeNull();
    expect(restored.found).toBe(true);
  });

  it('B2-S02: シリアライズJSON形式と余分なキーの排除', () => {
    const custom = createCustomRule();
    const serialized = serializeRule(custom);
    const parsed = JSON.parse(serialized);

    expect(parsed.version).toBe(RULE_STORAGE_VERSION);
    const defaultKeys = Object.keys(DEFAULT_RULE).sort();
    expect(Object.keys(parsed.rule).sort()).toEqual(defaultKeys);

    // 余分なキーを足したルールを渡しても保存されない
    const ruleWithExtra = {
      ...custom,
      extraField: 'unexpected'
    } as unknown as Rule;
    const parsedWithExtra = JSON.parse(serializeRule(ruleWithExtra));
    expect(Object.keys(parsedWithExtra.rule).sort()).toEqual(defaultKeys);
    expect('extraField' in parsedWithExtra.rule).toBe(false);
  });

  it('B2-S03: 欠落した項目の個別補完', () => {
    const custom = createCustomRule();
    const targets: (keyof Rule)[] = [
      'north',
      'tsumoLoss',
      'localYakuSet',
      'openRiichi'
    ];

    for (const target of targets) {
      const customRecord = { ...custom } as Record<string, unknown>;
      delete customRecord[target];
      const raw = JSON.stringify({
        version: RULE_STORAGE_VERSION,
        rule: customRecord
      });
      const restored = restoreRule(raw);

      expect(restored.issues.map(i => i.key)).toEqual([target]);
      expect(restored.rule[target]).toBe(DEFAULT_RULE[target]);
      for (const key of Object.keys(DEFAULT_RULE) as (keyof Rule)[]) {
        if (key !== target) {
          expect(restored.rule[key]).toBe(custom[key]);
        }
      }
    }

    // 4項目すべて欠落かつ他は所定値
    const baseRecord = { ...DEFAULT_RULE } as Record<string, unknown>;
    for (const target of targets) {
      delete baseRecord[target];
    }
    const raw4 = JSON.stringify({
      version: RULE_STORAGE_VERSION,
      rule: baseRecord
    });
    const restored4 = restoreRule(raw4);
    expect(compareRules(restored4.rule, DEFAULT_RULE)).toBe(true);
    expect(restored4.issues.length).toBe(4);
  });

  it('B2-S04: 不正値の個別補完とバリデーション', () => {
    const custom = createCustomRule();
    const invalidRecord = {
      ...custom,
      red: 3,
      honbaPoint: 100,
      kuitan: 1
    } as Record<string, unknown>;

    const raw = JSON.stringify({
      version: RULE_STORAGE_VERSION,
      rule: invalidRecord
    });
    const restored = restoreRule(raw);

    const issueKeys = new Set(restored.issues.map(i => i.key));
    expect(issueKeys).toEqual(new Set(['red', 'honbaPoint', 'kuitan']));
    expect(restored.rule.red).toBe(DEFAULT_RULE.red);
    expect(restored.rule.honbaPoint).toBe(DEFAULT_RULE.honbaPoint);
    expect(restored.rule.kuitan).toBe(DEFAULT_RULE.kuitan);

    expect(restored.rule.depositPoint).toBe(custom.depositPoint);
    expect(restored.rule.ippatsu).toBe(custom.ippatsu);
    expect(restored.rule.north).toBe(custom.north);
    expect(restored.rule.tsumoLoss).toBe(custom.tsumoLoss);

    expect(isValidRule(restored.rule)).toBe(true);
    expect(restored.reset).toBe(false);
  });

  it('B2-S05: 保存データに含まれる余分なキーの除外', () => {
    const custom = createCustomRule();
    const raw = JSON.stringify({
      version: RULE_STORAGE_VERSION,
      rule: { ...custom, foo: 1 }
    });
    const restored = restoreRule(raw);
    expect('foo' in restored.rule).toBe(false);
    expect(restored.issues).toEqual([]);
  });

  it('B2-S06: 版番号不一致による全体リセット', () => {
    const custom = createCustomRule();
    const invalidVersions = [undefined, '1', '2', '3', 4, 0, 1.5, null];

    for (const ver of invalidVersions) {
      const payload: Record<string, unknown> = { rule: custom };
      if (ver !== undefined) {
        payload.version = ver;
      }
      const raw = JSON.stringify(payload);
      const restored = restoreRule(raw);

      expect(restored.reset).toBe(true);
      expect(restored.resetReason).toBe('version');
      expect(compareRules(restored.rule, DEFAULT_RULE)).toBe(true);
      expect(restored.issues).toEqual([]);
      expect(restored.found).toBe(true);
    }
  });

  it('B2-S07: 破損JSONおよび不正形式によるリセット', () => {
    // '{'・'' → 'parse'
    for (const broken of ['{', '']) {
      const restored = restoreRule(broken);
      expect(restored.reset).toBe(true);
      expect(restored.resetReason).toBe('parse');
      expect(compareRules(restored.rule, DEFAULT_RULE)).toBe(true);
      expect(restored.issues).toEqual([]);
      expect(restored.found).toBe(true);
    }

    // 'null'・'42'・'[]'・'"x"' → 'format'
    for (const notObj of ['null', '42', '[]', '"x"']) {
      const restored = restoreRule(notObj);
      expect(restored.reset).toBe(true);
      expect(restored.resetReason).toBe('format');
      expect(compareRules(restored.rule, DEFAULT_RULE)).toBe(true);
      expect(restored.issues).toEqual([]);
      expect(restored.found).toBe(true);
    }

    // {"version":2,"rule":null}・{"version":2}・{"version":1,"rule":null} → 'format'
    for (const badRule of [
      JSON.stringify({ version: RULE_STORAGE_VERSION, rule: null }),
      JSON.stringify({ version: RULE_STORAGE_VERSION }),
      JSON.stringify({ version: 1, rule: null })
    ]) {
      const restored = restoreRule(badRule);
      expect(restored.reset).toBe(true);
      expect(restored.resetReason).toBe('format');
      expect(compareRules(restored.rule, DEFAULT_RULE)).toBe(true);
      expect(restored.issues).toEqual([]);
      expect(restored.found).toBe(true);
    }
  });

  it('B2-S08: 保存データが存在しない場合(null)の初期化', () => {
    const restored = restoreRule(null);
    expect(restored.found).toBe(false);
    expect(restored.reset).toBe(false);
    expect(restored.resetReason).toBeNull();
    expect(restored.issues).toEqual([]);
    expect(compareRules(restored.rule, DEFAULT_RULE)).toBe(true);
  });

  it('B2-S09: 復元結果が毎回新しいオブジェクトであることの検証', () => {
    const s08Result = restoreRule(null);
    expect(s08Result.rule).not.toBe(DEFAULT_RULE);
    s08Result.rule.honbaPoint = 9999;
    expect(DEFAULT_RULE.honbaPoint).toBe(200);

    const s06Result = restoreRule(
      JSON.stringify({ version: 2, rule: createCustomRule() })
    );
    expect(s06Result.rule).not.toBe(DEFAULT_RULE);
    s06Result.rule.honbaPoint = 8888;
    expect(DEFAULT_RULE.honbaPoint).toBe(200);
  });

  it('B2-S10: loadRuleにおける保存データ不在時の挙動と不変性', () => {
    const map = new Map<string, string>();
    const setItemMock = vi.fn((key: string, value: string) => {
      map.set(key, value);
    });
    const getItemMock = vi.fn((key: string) => map.get(key) ?? null);
    const storage: RuleStorage = { getItem: getItemMock, setItem: setItemMock };

    const result = loadRule(storage);
    expect(compareRules(result.rule, DEFAULT_RULE)).toBe(true);
    expect(result.found).toBe(false);
    expect(setItemMock).toHaveBeenCalledTimes(0);

    // 補完が起きる保存値でも setItem は呼ばれない
    map.set(
      RULE_STORAGE_KEY,
      JSON.stringify({
        version: RULE_STORAGE_VERSION,
        rule: { red: 1 }
      })
    );
    setItemMock.mockClear();

    const result2 = loadRule(storage);
    expect(result2.found).toBe(true);
    expect(result2.issues.length).toBeGreaterThan(0);
    expect(setItemMock).toHaveBeenCalledTimes(0);
  });

  it('B2-S11: loadRuleにおけるストレージ無効または例外時のフォールバック', () => {
    const targets: (RuleStorage | null | undefined)[] = [
      null,
      undefined,
      {
        getItem: () => {
          throw new Error('Storage access denied');
        },
        setItem: () => {}
      }
    ];

    for (const storage of targets) {
      const result = loadRule(storage);
      expect(result.reset).toBe(true);
      expect(result.resetReason).toBe('unavailable');
      expect(result.found).toBe(false);
      expect(result.issues).toEqual([]);
      expect(compareRules(result.rule, DEFAULT_RULE)).toBe(true);
    }
  });

  it('B2-S12: saveRuleにおける正常保存・連携読み込みと例外ハンドリング', () => {
    const map = new Map<string, string>();
    const storage: RuleStorage = {
      getItem: key => map.get(key) ?? null,
      setItem: (key, value) => {
        map.set(key, value);
      }
    };
    const custom = createCustomRule();

    const saveResult = saveRule(storage, custom);
    expect(saveResult).toBe(true);
    expect(map.get(RULE_STORAGE_KEY)).toBe(serializeRule(custom));

    const loaded = loadRule(storage);
    expect(compareRules(loaded.rule, custom)).toBe(true);

    // setItem が例外の保存先・null
    expect(saveRule(null, custom)).toBe(false);

    const throwingStorage: RuleStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('Quota exceeded');
      }
    };
    expect(saveRule(throwingStorage, custom)).toBe(false);
  });
});

describe('v1 保存形式からの移行 (I196-S01〜S08)', () => {
  const createV1Rule = (
    overrides: Record<string, unknown> = {}
  ): Record<string, unknown> => ({
    red: 1,
    honbaPoint: 200,
    depositPoint: 1000,
    ippatsu: true,
    kuitan: true,
    roundedMangan: false,
    doubleWindFu: 4,
    accumlatedYakuman: true,
    multipleYakuman: true,
    kokushi13DoubleYakuman: true,
    suankoTankiDoubleYakuman: true,
    daisushiDoubleYakuman: true,
    pureChurenDoubleYakuman: true,
    north: 'nukidora',
    tsumoLoss: 'loss',
    localYaku: false,
    openRiichi: false,
    ...overrides
  });

  it('I196-S01: 旧4項目すべて true のときのみ doubleYakuman が true になる', () => {
    const raw = JSON.stringify({ version: 1, rule: createV1Rule() });
    const restored = restoreRule(raw);
    expect(restored.rule.doubleYakuman).toBe(true);
    expect(restored.issues).toEqual([]);
    expect(restored.reset).toBe(false);
  });

  it('I196-S02: 旧4項目のうち1つでも false なら doubleYakuman は false になる', () => {
    const oldKeys = [
      'kokushi13DoubleYakuman',
      'suankoTankiDoubleYakuman',
      'daisushiDoubleYakuman',
      'pureChurenDoubleYakuman'
    ] as const;
    for (const key of oldKeys) {
      const raw = JSON.stringify({
        version: 1,
        rule: createV1Rule({ [key]: false })
      });
      const restored = restoreRule(raw);
      expect(restored.rule.doubleYakuman).toBe(false);
      expect(restored.issues).toEqual([]);
      expect(restored.reset).toBe(false);
    }
  });

  it('I196-S03: localYaku が true で ichibangai、false で none に移行される', () => {
    const on = restoreRule(
      JSON.stringify({ version: 1, rule: createV1Rule({ localYaku: true }) })
    );
    expect(on.rule.localYakuSet).toBe('ichibangai');
    expect(on.issues).toEqual([]);

    const off = restoreRule(
      JSON.stringify({ version: 1, rule: createV1Rule({ localYaku: false }) })
    );
    expect(off.rule.localYakuSet).toBe('none');
    expect(off.issues).toEqual([]);
  });

  it('I196-S04: v1 の他項目は保持され、正しい v1 では issues が空かつ reset が false', () => {
    const raw = JSON.stringify({
      version: 1,
      rule: createV1Rule({
        red: 2,
        tsumoLoss: 'ron-split',
        honbaPoint: 400,
        localYaku: true,
        kokushi13DoubleYakuman: false
      })
    });
    const restored = restoreRule(raw);
    expect(restored.rule.red).toBe(2);
    expect(restored.rule.tsumoLoss).toBe('ron-split');
    expect(restored.rule.honbaPoint).toBe(400);
    expect(restored.rule.doubleYakuman).toBe(false);
    expect(restored.rule.localYakuSet).toBe('ichibangai');
    expect(restored.issues).toEqual([]);
    expect(restored.reset).toBe(false);
    expect(restored.resetReason).toBeNull();
  });

  it('I196-S05: 旧4項目の1つが欠落または非真偽値なら doubleYakuman 既定(true)と issue になる', () => {
    const missing = Object.fromEntries(
      Object.entries(createV1Rule()).filter(
        ([k]) => k !== 'kokushi13DoubleYakuman'
      )
    );
    const restoredMissing = restoreRule(
      JSON.stringify({ version: 1, rule: missing })
    );
    expect(restoredMissing.rule.doubleYakuman).toBe(true);
    expect(restoredMissing.issues.map(i => i.key)).toEqual(['doubleYakuman']);
    expect(restoredMissing.reset).toBe(false);

    const nonBoolean = restoreRule(
      JSON.stringify({
        version: 1,
        rule: createV1Rule({ daisushiDoubleYakuman: 'yes' })
      })
    );
    expect(nonBoolean.rule.doubleYakuman).toBe(true);
    expect(nonBoolean.issues.map(i => i.key)).toEqual(['doubleYakuman']);

    // v1 に新キーが紛れ込んでいても移行結果より優先させない
    const polluted = migrateV1Rule(
      createV1Rule({
        kokushi13DoubleYakuman: false,
        doubleYakuman: true,
        localYaku: false,
        localYakuSet: 'holojan'
      })
    );
    expect(polluted.doubleYakuman).toBe(false);
    expect(polluted.localYakuSet).toBe('none');
  });

  it('I197-S01: 保存済みの localYakuSet: holojan が v3 のまま検証を通って復元され、版は 3 のままである', () => {
    // 理由: #197 は Rule のキーを増やさない(holojan は #196 で型にある)ため版を上げない方針の確認
    expect(RULE_STORAGE_VERSION).toBe(3);
    const holojan: Rule = { ...createCustomRule(), localYakuSet: 'holojan' };
    const restored = restoreRule(JSON.stringify({ version: 3, rule: holojan }));
    expect(restored.reset).toBe(false);
    expect(restored.issues).toEqual([]);
    expect(restored.rule).toEqual(holojan);
  });

  it('I196-S06: version が 4 や 0 のときは resetReason が version になる', () => {
    for (const version of [4, 0]) {
      const restored = restoreRule(
        JSON.stringify({ version, rule: createCustomRule() })
      );
      expect(restored.reset).toBe(true);
      expect(restored.resetReason).toBe('version');
    }
  });

  it('I196-S07: serializeRule の出力は version が 3 で旧5キーを含まない', () => {
    const serialized = serializeRule(createCustomRule());
    const parsed = JSON.parse(serialized) as {
      version: number;
      rule: Record<string, unknown>;
    };
    expect(parsed.version).toBe(3);
    expect(RULE_STORAGE_VERSION).toBe(3);
    for (const oldKey of [
      'kokushi13DoubleYakuman',
      'suankoTankiDoubleYakuman',
      'daisushiDoubleYakuman',
      'pureChurenDoubleYakuman',
      'localYaku'
    ]) {
      expect(oldKey in parsed.rule).toBe(false);
    }
  });

  it('I196-S08: localYaku が欠落した v1 では localYakuSet 既定(none)と issue になる', () => {
    const missingLocal = Object.fromEntries(
      Object.entries(createV1Rule()).filter(([k]) => k !== 'localYaku')
    );
    const restored = restoreRule(
      JSON.stringify({ version: 1, rule: missingLocal })
    );
    expect(restored.rule.localYakuSet).toBe('none');
    expect(restored.issues.map(i => i.key)).toEqual(['localYakuSet']);
  });
});

describe('v2 保存形式からの移行と版3の往復 (I198-S01〜S04)', () => {
  const createV1Rule = (
    overrides: Record<string, unknown> = {}
  ): Record<string, unknown> => ({
    red: 1,
    honbaPoint: 200,
    depositPoint: 1000,
    ippatsu: true,
    kuitan: true,
    roundedMangan: false,
    doubleWindFu: 4,
    accumlatedYakuman: true,
    multipleYakuman: true,
    kokushi13DoubleYakuman: true,
    suankoTankiDoubleYakuman: true,
    daisushiDoubleYakuman: true,
    pureChurenDoubleYakuman: true,
    north: 'nukidora',
    tsumoLoss: 'loss',
    localYaku: false,
    openRiichi: false,
    ...overrides
  });

  const createV2Rule = (
    overrides: Record<string, unknown> = {}
  ): Record<string, unknown> => {
    const { tenhoDoubleYakuman: _, ...rest } = createCustomRule();
    return { ...rest, ...overrides };
  };

  it('I198-S01: v1 の保存値を読むと issues が空で tenhoDoubleYakuman が always になる', () => {
    const raw = JSON.stringify({ version: 1, rule: createV1Rule() });
    const restored = restoreRule(raw);
    expect(restored.issues).toEqual([]);
    expect(restored.reset).toBe(false);
    expect(restored.rule.tenhoDoubleYakuman).toBe('always');
  });

  it('I198-S02: v1 に混入した tenhoDoubleYakuman は捨てられ既定値 always に移行される', () => {
    const migrated = migrateV1Rule(
      createV1Rule({ tenhoDoubleYakuman: 'by-winning-tile' })
    );
    expect('tenhoDoubleYakuman' in migrated).toBe(false);

    const restored = restoreRule(
      JSON.stringify({
        version: 1,
        rule: createV1Rule({ tenhoDoubleYakuman: 'by-winning-tile' })
      })
    );
    expect(restored.issues).toEqual([]);
    expect(restored.rule.tenhoDoubleYakuman).toBe('always');
  });

  it('I198-S03: v2 の保存値(tenhoDoubleYakuman なし)を読むと issues が空で always になり他項目は保持される', () => {
    const v2 = createV2Rule();
    const restored = restoreRule(JSON.stringify({ version: 2, rule: v2 }));
    expect(restored.issues).toEqual([]);
    expect(restored.reset).toBe(false);
    expect(restored.resetReason).toBeNull();
    expect(restored.rule.tenhoDoubleYakuman).toBe('always');
    expect(restored.rule.red).toBe(2);
    expect(restored.rule.doubleYakuman).toBe(false);
    expect(restored.rule.localYakuSet).toBe('ichibangai');
  });

  it('I198-S04: migrateV2Rule は既存キーの上書きをせず、不正値なら validateRule の issue になる。v3 の往復も一致する', () => {
    const withUndefined = migrateV2Rule({
      ...createV2Rule(),
      tenhoDoubleYakuman: undefined
    });
    expect('tenhoDoubleYakuman' in withUndefined).toBe(true);
    expect(withUndefined.tenhoDoubleYakuman).toBeUndefined();

    const restoredInvalid = restoreRule(
      JSON.stringify({
        version: 2,
        rule: createV2Rule({ tenhoDoubleYakuman: 'invalid' })
      })
    );
    expect(restoredInvalid.issues.map(i => i.key)).toEqual([
      'tenhoDoubleYakuman'
    ]);
    expect(restoredInvalid.rule.tenhoDoubleYakuman).toBe('always');

    const v3Rule: Rule = {
      ...DEFAULT_RULE,
      tenhoDoubleYakuman: 'by-winning-tile'
    };
    const roundTrip = restoreRule(serializeRule(v3Rule));
    expect(roundTrip.issues).toEqual([]);
    expect(compareRules(roundTrip.rule, v3Rule)).toBe(true);
  });
});

describe('toStoredRule・restoreStoredRule の単体検証 (I113)', () => {
  it('I113-S01: toStoredRule は版3と15項目のみの Rule を返し、余分なキーを除外する', () => {
    const custom = createCustomRule();
    const withExtra = {
      ...custom,
      extraKey: 'ignored'
    } as unknown as Rule;
    const stored = toStoredRule(withExtra);

    expect(stored.version).toBe(RULE_STORAGE_VERSION);
    expect(Object.keys(stored.rule).sort()).toEqual(
      Object.keys(DEFAULT_RULE).sort()
    );
    expect(compareRules(stored.rule, custom)).toBe(true);
    expect('extraKey' in stored.rule).toBe(false);
  });

  it('I113-S02: restoreStoredRule は JSON 解析済みの値から復元・移行・エラー判定を行う', () => {
    const custom = createCustomRule();
    const restored = restoreStoredRule(toStoredRule(custom));
    expect(restored.reset).toBe(false);
    expect(restored.resetReason).toBeNull();
    expect(restored.issues).toEqual([]);
    expect(restored.found).toBe(true);
    expect(compareRules(restored.rule, custom)).toBe(true);

    // 未知バージョンや非オブジェクトでは reset
    const badVersion = restoreStoredRule({ version: 99, rule: custom });
    expect(badVersion.reset).toBe(true);
    expect(badVersion.resetReason).toBe('version');

    const badShape = restoreStoredRule(null);
    expect(badShape.reset).toBe(true);
    expect(badShape.resetReason).toBe('format');

    const badRule = restoreStoredRule({
      version: RULE_STORAGE_VERSION,
      rule: null
    });
    expect(badRule.reset).toBe(true);
    expect(badRule.resetReason).toBe('format');
  });
});
