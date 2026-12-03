import type { Rule } from './rule';
import { RULE_PRESETS } from './rule-preset';
import {
  type RuleStorage,
  restoreStoredRule,
  toStoredRule
} from './rule-storage';

/** 利用者プリセットの保存キー */
export const USER_PRESETS_STORAGE_KEY = 'mj3calc.userPresets';

/** 利用者プリセット保存形式の版 */
export const USER_PRESETS_STORAGE_VERSION = 1;

/** 利用者プリセットの保存上限 */
export const USER_PRESET_LIMIT = 10;

/** 利用者プリセット名の最大文字数(コードポイント数) */
export const USER_PRESET_NAME_MAX = 20;

export interface UserPreset {
  name: string;
  rule: Rule;
}

export type UserPresetsLoadStatus =
  | 'none'
  | 'ok'
  | 'repaired'
  | 'reset'
  | 'unavailable';

export interface LoadedUserPresets {
  presets: UserPreset[];
  status: UserPresetsLoadStatus;
}

export type PresetNameError = 'empty' | 'too-long' | 'builtin';

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** プリセット名の前後の空白を取り除く */
export const normalizePresetName = (raw: string): string => raw.trim();

/** 正規化済みのプリセット名を検査する */
export const validatePresetName = (name: string): PresetNameError | null => {
  if (name.length === 0) {
    return 'empty';
  }
  if ([...name].length > USER_PRESET_NAME_MAX) {
    return 'too-long';
  }
  if (RULE_PRESETS.some(preset => preset.name === name)) {
    return 'builtin';
  }
  return null;
};

/** ストレージから利用者プリセットを読み込む */
export const loadUserPresets = (
  storage: RuleStorage | null | undefined
): LoadedUserPresets => {
  if (!storage) {
    return { presets: [], status: 'unavailable' };
  }

  let raw: string | null;
  try {
    raw = storage.getItem(USER_PRESETS_STORAGE_KEY);
  } catch {
    return { presets: [], status: 'unavailable' };
  }

  if (raw === null) {
    return { presets: [], status: 'none' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { presets: [], status: 'reset' };
  }

  if (
    !isPlainObject(parsed) ||
    parsed.version !== USER_PRESETS_STORAGE_VERSION ||
    !Array.isArray(parsed.presets)
  ) {
    return { presets: [], status: 'reset' };
  }

  const presets: UserPreset[] = [];
  const seenNames = new Set<string>();
  let repaired = false;

  for (const element of parsed.presets) {
    if (presets.length >= USER_PRESET_LIMIT) {
      repaired = true;
      break;
    }

    if (!isPlainObject(element) || typeof element.name !== 'string') {
      repaired = true;
      continue;
    }

    const name = normalizePresetName(element.name);
    if (validatePresetName(name) !== null || seenNames.has(name)) {
      repaired = true;
      continue;
    }

    const restored = restoreStoredRule(element.stored);
    if (restored.reset) {
      repaired = true;
      continue;
    }

    if (name !== element.name || restored.issues.length > 0) {
      repaired = true;
    }

    seenNames.add(name);
    presets.push({ name, rule: restored.rule });
  }

  return {
    presets,
    status: repaired ? 'repaired' : 'ok'
  };
};

/** 利用者プリセット全件をストレージへ保存する */
export const saveUserPresets = (
  storage: RuleStorage | null | undefined,
  presets: readonly UserPreset[]
): boolean => {
  if (!storage) {
    return false;
  }

  try {
    const payload = {
      version: USER_PRESETS_STORAGE_VERSION,
      presets: presets.map(preset => ({
        name: preset.name,
        stored: toStoredRule(preset.rule)
      }))
    };
    storage.setItem(USER_PRESETS_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
};

/** 同名があれば同じ位置で差し替え、無ければ末尾に追加。追加で上限を超えるときは元の配列の複製を返す */
export const upsertUserPreset = (
  presets: readonly UserPreset[],
  preset: UserPreset
): UserPreset[] => {
  const entry: UserPreset = { name: preset.name, rule: { ...preset.rule } };
  const index = presets.findIndex(p => p.name === entry.name);
  if (index >= 0) {
    return presets.map((p, i) => (i === index ? entry : p));
  }
  if (presets.length >= USER_PRESET_LIMIT) {
    return [...presets];
  }
  return [...presets, entry];
};

/** names に含まれるものをすべて除く(順序は保つ) */
export const removeUserPresets = (
  presets: readonly UserPreset[],
  names: readonly string[]
): UserPreset[] => {
  const target = new Set(names);
  return presets.filter(preset => !target.has(preset.name));
};
