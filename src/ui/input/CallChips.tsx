import type React from 'react';
import { ActionChipBar } from '../expressive';
import { useAppDispatch, useAppState } from '../state';
import { buildCallChips } from './call-actions';

export function CallChips(): React.JSX.Element {
  const state = useAppState();
  const dispatch = useAppDispatch();
  const chips = buildCallChips(state, dispatch);
  return <ActionChipBar aria-label="副露の候補" chips={chips} />;
}
