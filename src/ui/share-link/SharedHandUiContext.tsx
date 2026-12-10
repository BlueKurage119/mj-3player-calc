import {
  type Dispatch,
  type ReactNode,
  type SetStateAction,
  createContext,
  useContext,
  useMemo,
  useState
} from 'react';
import type React from 'react';

/** 牌姿 URL の読み込みが画面に出している状態。他の部品が参照する */
export interface SharedHandUiFlags {
  /** 牌姿の通知(Snackbar)を表示中。PwaUpdatePrompt はこの間表示を待つ */
  noticeActive: boolean;
  /** 確認ダイアログの表示待ち(読み込み中を含む)。物理キーボードの入力を受けない */
  confirmPending: boolean;
}

const DEFAULT_FLAGS: SharedHandUiFlags = {
  noticeActive: false,
  confirmPending: false
};

const FlagsContext = createContext<SharedHandUiFlags>(DEFAULT_FLAGS);
const SetFlagsContext = createContext<Dispatch<
  SetStateAction<SharedHandUiFlags>
> | null>(null);

export function SharedHandUiProvider(props: {
  children: ReactNode;
}): React.JSX.Element {
  const [flags, setFlags] = useState<SharedHandUiFlags>(DEFAULT_FLAGS);
  const stableFlags = useMemo(() => flags, [flags]);
  return (
    <FlagsContext value={stableFlags}>
      <SetFlagsContext value={setFlags}>{props.children}</SetFlagsContext>
    </FlagsContext>
  );
}

/** Provider の外では常に両方 false */
export const useSharedHandUiFlags = (): SharedHandUiFlags =>
  useContext(FlagsContext);

export const useSetSharedHandUiFlags = (): Dispatch<
  SetStateAction<SharedHandUiFlags>
> => {
  const set = useContext(SetFlagsContext);
  if (set === null) {
    throw new Error(
      'useSetSharedHandUiFlags は SharedHandUiProvider の内側で使用してください'
    );
  }
  return set;
};
