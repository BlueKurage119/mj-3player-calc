import { useCallback, useRef, useState } from 'react';
import type { Rule } from '../../core/rule';
import {
  type UserPreset,
  loadUserPresets,
  normalizePresetName,
  removeUserPresets,
  saveUserPresets,
  upsertUserPreset
} from '../../core/user-presets';
import { safeLocalStorage } from '../state/rule-persistence';

export function useUserPresets(): {
  presets: UserPreset[];
  save: (name: string, rule: Rule) => boolean;
  remove: (names: readonly string[]) => boolean;
} {
  const [presets, setPresets] = useState<UserPreset[]>(
    () => loadUserPresets(safeLocalStorage()).presets
  );
  const presetsRef = useRef<UserPreset[]>(presets);

  const save = useCallback((name: string, rule: Rule): boolean => {
    const normalized = normalizePresetName(name);
    const next = upsertUserPreset(presetsRef.current, {
      name: normalized,
      rule
    });
    presetsRef.current = next;
    setPresets(next);
    return saveUserPresets(safeLocalStorage(), next);
  }, []);

  const remove = useCallback((names: readonly string[]): boolean => {
    const next = removeUserPresets(presetsRef.current, names);
    presetsRef.current = next;
    setPresets(next);
    return saveUserPresets(safeLocalStorage(), next);
  }, []);

  return { presets, save, remove };
}
