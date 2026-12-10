import type React from 'react';
import { usePwaUpdate } from '../../pwa/use-pwa-update';
import { Snackbar } from '../expressive';
import { useSharedHandUiFlags } from '../share-link/SharedHandUiContext';

/** PWA の新バージョン待機を検知し、画面下部に更新通知を表示する */
export function PwaUpdatePrompt(): React.JSX.Element {
  const { needRefresh, updating, applyUpdate } = usePwaUpdate();
  // 牌姿の通知を出している間は表示を待つ(Issue #215)
  const { noticeActive } = useSharedHandUiFlags();

  return (
    <Snackbar
      open={needRefresh && !noticeActive}
      message="新しいバージョンがあります"
      actionLabel="更新"
      actionDisabled={updating}
      onAction={() => {
        void applyUpdate();
      }}
    />
  );
}
