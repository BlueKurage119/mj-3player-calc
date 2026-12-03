// @vitest-environment happy-dom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDefaultRule } from '../../core/rule';
import {
  USER_PRESETS_STORAGE_KEY,
  loadUserPresets
} from '../../core/user-presets';
import { useUserPresets } from './use-user-presets';

describe('I113: useUserPresets', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    cleanup();
  });

  it('I113-HOOK01: 初期読み込み・保存(名前正規化)・削除が localStorage と同期する', () => {
    const r1 = { ...createDefaultRule(), red: 0 as const };
    const r2 = { ...createDefaultRule(), kuitan: false };

    const { result } = renderHook(() => useUserPresets());
    expect(result.current.presets).toEqual([]);

    let saved = false;
    act(() => {
      saved = result.current.save(' 家ルール ', r1);
    });
    expect(saved).toBe(true);
    expect(result.current.presets.map(p => p.name)).toEqual(['家ルール']);

    act(() => {
      saved = result.current.save('大会用', r2);
    });
    expect(saved).toBe(true);
    expect(result.current.presets.map(p => p.name)).toEqual([
      '家ルール',
      '大会用'
    ]);

    const stored = loadUserPresets(window.localStorage);
    expect(stored.status).toBe('ok');
    expect(stored.presets.map(p => p.name)).toEqual(['家ルール', '大会用']);

    let removed = false;
    act(() => {
      removed = result.current.remove(['家ルール']);
    });
    expect(removed).toBe(true);
    expect(result.current.presets.map(p => p.name)).toEqual(['大会用']);
    expect(
      window.localStorage.getItem(USER_PRESETS_STORAGE_KEY)
    ).not.toBeNull();
  });

  it('I113-HOOK02: 保存失敗時でも状態は更新し false を返す', () => {
    const r1 = { ...createDefaultRule(), red: 0 as const };
    const { result } = renderHook(() => useUserPresets());

    vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceeded');
    });

    let saved = true;
    act(() => {
      saved = result.current.save('失敗テスト', r1);
    });
    expect(saved).toBe(false);
    expect(result.current.presets.map(p => p.name)).toEqual(['失敗テスト']);
  });
});
