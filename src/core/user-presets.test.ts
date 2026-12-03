import { describe, expect, it, vi } from 'vitest';
import { createDefaultRule, type Rule } from './rule';
import { RULE_PRESETS } from './rule-preset';
import {
  RULE_STORAGE_VERSION,
  type RuleStorage,
  toStoredRule
} from './rule-storage';
import {
  loadUserPresets,
  normalizePresetName,
  removeUserPresets,
  saveUserPresets,
  upsertUserPreset,
  USER_PRESET_LIMIT,
  USER_PRESET_NAME_MAX,
  USER_PRESETS_STORAGE_KEY,
  USER_PRESETS_STORAGE_VERSION,
  validatePresetName
} from './user-presets';

const createMapStorage = (): {
  storage: RuleStorage;
  map: Map<string, string>;
  setItemMock: ReturnType<typeof vi.fn>;
} => {
  const map = new Map<string, string>();
  const setItemMock = vi.fn((key: string, value: string) => {
    map.set(key, value);
  });
  const storage: RuleStorage = {
    getItem: key => map.get(key) ?? null,
    setItem: setItemMock
  };
  return { storage, map, setItemMock };
};

describe('I113: 利用者プリセット (user-presets)', () => {
  it('I113-定数と名前の正規化・検証: Unicodeコードポイント20文字上限と組み込み同名拒否', () => {
    expect(USER_PRESETS_STORAGE_KEY).toBe('mj3calc.userPresets');
    expect(USER_PRESETS_STORAGE_VERSION).toBe(1);
    expect(USER_PRESET_LIMIT).toBe(10);
    expect(USER_PRESET_NAME_MAX).toBe(20);

    expect(normalizePresetName('  家ルール \t\n')).toBe('家ルール');
    expect(normalizePresetName('   ')).toBe('');

    expect(validatePresetName('')).toBe('empty');
    expect(validatePresetName('あ')).toBeNull();

    const twentyMahjong = '\u{1F004}'.repeat(20);
    expect(twentyMahjong.length).toBe(40);
    expect([...twentyMahjong].length).toBe(20);
    expect(validatePresetName(twentyMahjong)).toBeNull();

    const twentyOneMahjong = '\u{1F004}'.repeat(21);
    expect(validatePresetName(twentyOneMahjong)).toBe('too-long');

    for (const builtin of RULE_PRESETS) {
      expect(validatePresetName(builtin.name)).toBe('builtin');
    }
  });

  it('I113-loadUserPresets分岐: none・unavailable・解析失敗・version不一致・配列でない', () => {
    expect(loadUserPresets(null)).toEqual({
      presets: [],
      status: 'unavailable'
    });
    expect(loadUserPresets(undefined)).toEqual({
      presets: [],
      status: 'unavailable'
    });
    const throwingStorage: RuleStorage = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {}
    };
    expect(loadUserPresets(throwingStorage)).toEqual({
      presets: [],
      status: 'unavailable'
    });

    const { storage, map, setItemMock } = createMapStorage();
    expect(loadUserPresets(storage)).toEqual({ presets: [], status: 'none' });

    const resetPayloads = [
      '{',
      'null',
      '[]',
      '"x"',
      JSON.stringify({ version: 2, presets: [] }),
      JSON.stringify({ version: 1, presets: {} }),
      JSON.stringify({ version: 1 })
    ];
    for (const raw of resetPayloads) {
      map.set(USER_PRESETS_STORAGE_KEY, raw);
      expect(loadUserPresets(storage)).toEqual({
        presets: [],
        status: 'reset'
      });
      // 読み込み時に書き戻さない
      expect(map.get(USER_PRESETS_STORAGE_KEY)).toBe(raw);
    }
    expect(setItemMock).not.toHaveBeenCalled();
  });

  it('I113-loadUserPresets部分廃棄: 不正な1件だけを捨て正常な他件を残し repaired になる', () => {
    const { storage, map, setItemMock } = createMapStorage();
    const validRule1: Rule = { ...createDefaultRule(), red: 0 };
    const validRule2: Rule = { ...createDefaultRule(), kuitan: false };

    map.set(
      USER_PRESETS_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        presets: [
          null,
          { name: 5, stored: toStoredRule(validRule1) },
          { name: '   ', stored: toStoredRule(validRule1) },
          {
            name: '\u{1F004}'.repeat(21),
            stored: toStoredRule(validRule1)
          },
          {
            name: '雀魂・一番街ルール',
            stored: toStoredRule(validRule1)
          },
          { name: 'ホロじゃんルール', stored: toStoredRule(validRule1) },
          { name: '正常1', stored: toStoredRule(validRule1) },
          { name: '正常1', stored: toStoredRule(validRule2) },
          { name: '未知版', stored: { version: 99, rule: validRule2 } },
          { name: '非オブジェクトRule', stored: { version: 3, rule: null } },
          { name: '正常2', stored: toStoredRule(validRule2) }
        ]
      })
    );

    const loaded = loadUserPresets(storage);
    expect(loaded.status).toBe('repaired');
    expect(loaded.presets).toHaveLength(2);
    expect(loaded.presets[0]?.name).toBe('正常1');
    expect(loaded.presets[0]?.rule).toEqual(validRule1);
    expect(loaded.presets[1]?.name).toBe('正常2');
    expect(loaded.presets[1]?.rule).toEqual(validRule2);
    expect(setItemMock).not.toHaveBeenCalled();
  });

  it('I113-loadUserPresets移行と補完: v1・v2移行、項目単位補完、前後空白トリム、11件以上切り捨て', () => {
    const { storage, map } = createMapStorage();
    const v1Rule = {
      red: 2,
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
      daisushiDoubleYakuman: false,
      pureChurenDoubleYakuman: true,
      north: 'nukidora',
      tsumoLoss: 'loss',
      localYaku: true,
      openRiichi: false
    };
    const { tenhoDoubleYakuman: _, ...v2Rule } = createDefaultRule();

    map.set(
      USER_PRESETS_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        presets: [
          { name: 'v1移行', stored: { version: 1, rule: v1Rule } },
          { name: 'v2移行', stored: { version: 2, rule: v2Rule } }
        ]
      })
    );

    const loadedMigrated = loadUserPresets(storage);
    expect(loadedMigrated.status).toBe('ok');
    expect(loadedMigrated.presets).toHaveLength(2);
    expect(loadedMigrated.presets[0]?.rule.localYakuSet).toBe('ichibangai');
    expect(loadedMigrated.presets[0]?.rule.doubleYakuman).toBe(false);
    expect(loadedMigrated.presets[0]?.rule.tenhoDoubleYakuman).toBe('always');
    expect(loadedMigrated.presets[1]?.rule.tenhoDoubleYakuman).toBe('always');

    // 項目単位の補完と名前トリムでは捨てずに採用して repaired
    map.set(
      USER_PRESETS_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        presets: [
          {
            name: ' 家ルール ',
            stored: { version: RULE_STORAGE_VERSION, rule: { red: 0 } }
          }
        ]
      })
    );
    const loadedRepaired = loadUserPresets(storage);
    expect(loadedRepaired.status).toBe('repaired');
    expect(loadedRepaired.presets).toHaveLength(1);
    expect(loadedRepaired.presets[0]?.name).toBe('家ルール');
    expect(loadedRepaired.presets[0]?.rule.red).toBe(0);
    expect(loadedRepaired.presets[0]?.rule.kuitan).toBe(true);

    // 11件以上は先頭10件に切る
    const eleven = Array.from({ length: 11 }, (_, i) => ({
      name: `ルール${i + 1}`,
      stored: toStoredRule({ ...createDefaultRule(), honbaPoint: i * 200 })
    }));
    map.set(
      USER_PRESETS_STORAGE_KEY,
      JSON.stringify({ version: 1, presets: eleven })
    );
    const loadedCapped = loadUserPresets(storage);
    expect(loadedCapped.status).toBe('repaired');
    expect(loadedCapped.presets.map(p => p.name)).toEqual(
      Array.from({ length: 10 }, (_, i) => `ルール${i + 1}`)
    );
  });

  it('I113-saveUserPresets往復とエラーハンドリング', () => {
    const { storage, map } = createMapStorage();
    const list = [
      { name: '赤なし', rule: { ...createDefaultRule(), red: 0 as const } },
      { name: '喰いタンなし', rule: { ...createDefaultRule(), kuitan: false } }
    ];

    expect(saveUserPresets(storage, list)).toBe(true);
    const raw = map.get(USER_PRESETS_STORAGE_KEY);
    expect(raw).toBeDefined();
    const parsed = JSON.parse(raw ?? '');
    expect(parsed.version).toBe(1);
    expect(parsed.presets).toHaveLength(2);
    expect(parsed.presets[0].name).toBe('赤なし');
    expect(parsed.presets[0].stored.version).toBe(RULE_STORAGE_VERSION);

    const loaded = loadUserPresets(storage);
    expect(loaded.status).toBe('ok');
    expect(loaded.presets).toHaveLength(2);
    expect(loaded.presets[0]?.name).toBe('赤なし');
    expect(loaded.presets[0]?.rule.red).toBe(0);
    expect(loaded.presets[1]?.name).toBe('喰いタンなし');
    expect(loaded.presets[1]?.rule.kuitan).toBe(false);

    expect(saveUserPresets(null, list)).toBe(false);
    expect(saveUserPresets(undefined, list)).toBe(false);
    const throwingStorage: RuleStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceeded');
      }
    };
    expect(saveUserPresets(throwingStorage, list)).toBe(false);
  });

  it('I113-upsertUserPreset・removeUserPresets: 位置保持・上限・複数削除', () => {
    const r0 = createDefaultRule();
    const r1 = { ...r0, red: 0 as const };
    const r2 = { ...r0, kuitan: false };
    const r3 = { ...r0, ippatsu: false };

    let presets = upsertUserPreset([], { name: 'A', rule: r1 });
    presets = upsertUserPreset(presets, { name: 'B', rule: r2 });
    expect(presets.map(p => p.name)).toEqual(['A', 'B']);

    // 同名上書きは元の位置を保つ
    presets = upsertUserPreset(presets, { name: 'A', rule: r3 });
    expect(presets.map(p => p.name)).toEqual(['A', 'B']);
    expect(presets[0]?.rule.ippatsu).toBe(false);
    expect(presets[1]?.rule.kuitan).toBe(false);

    // 10件到達時は新規追加されないが同名上書きはできる
    let full = Array.from({ length: 10 }, (_, i) => ({
      name: `P${i}`,
      rule: { ...r0, honbaPoint: i * 200 }
    }));
    const unchanged = upsertUserPreset(full, { name: 'P10', rule: r1 });
    expect(unchanged).toHaveLength(10);
    expect(unchanged).not.toBe(full);
    expect(unchanged.map(p => p.name)).toEqual(full.map(p => p.name));

    full = upsertUserPreset(full, { name: 'P2', rule: r2 });
    expect(full).toHaveLength(10);
    expect(full[2]?.rule.kuitan).toBe(false);

    // removeUserPresets: 複数削除と順序保持、存在しない名前は無視
    const removed = removeUserPresets(full, ['P1', '存在しない', 'P5', 'P0']);
    expect(removed.map(p => p.name)).toEqual([
      'P2',
      'P3',
      'P4',
      'P6',
      'P7',
      'P8',
      'P9'
    ]);
  });
});
